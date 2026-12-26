#include "CtImport.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "PhysicsEngine/BodySetup.h"
#if WITH_EDITOR
#include "AssetRegistry/AssetRegistryModule.h"
#include "BoneWeights.h"
#include "MeshDescription.h"
#include "ReferenceSkeleton.h"
#include "SkeletalMeshAttributes.h"
#include "StaticToSkeletalMeshConverter.h"
#include "StaticMeshAttributes.h"
#include "UObject/Package.h"
#include "UObject/UnrealType.h"
#endif

UStaticMesh* UCtImport::ImportMesh(const FString& File, const FString& PackagePath, const FString& Name, const FString& MaterialPath, bool bNanite)
{
#if WITH_EDITOR
	TArray<uint8> Data;
	if (!FFileHelper::LoadFileToArray(Data, *File) || Data.Num() < 12 || FMemory::Memcmp(Data.GetData(), "CTM1", 4) != 0) return nullptr;
	int64 At = 4;
	auto Int = [&]() { int32 V = 0; FMemory::Memcpy(&V, Data.GetData() + At, 4); At += 4; return V; };
	auto Floats = [&](TArray<float>& Out, int32 Count) { Out.SetNumUninitialized(Count); FMemory::Memcpy(Out.GetData(), Data.GetData() + At, (int64)Count * 4); At += (int64)Count * 4; };
	const int32 Parts = Int(), Collide = Int();

	UPackage* Package = CreatePackage(*(PackagePath / Name));
	Package->FullyLoad();
	UStaticMesh* Mesh = FindObject<UStaticMesh>(Package, *Name);
	const bool bNew = Mesh == nullptr;
	if (bNew) Mesh = NewObject<UStaticMesh>(Package, *Name, RF_Public | RF_Standalone);
	Mesh->PreEditChange(nullptr);
	Mesh->SetNumSourceModels(1);
	Mesh->GetStaticMaterials().Reset();
	FMeshBuildSettings& Build = Mesh->GetSourceModel(0).BuildSettings;
	Build.bRecomputeNormals = false; Build.bRecomputeTangents = true; Build.bUseMikkTSpace = true; Build.bGenerateLightmapUVs = false; Build.bRemoveDegenerates = true; Build.bUseFullPrecisionUVs = true;

	FMeshDescription* Desc = Mesh->CreateMeshDescription(0);
	FStaticMeshAttributes Attr(*Desc);
	Attr.Register();
	TVertexAttributesRef<FVector3f> Positions = Attr.GetVertexPositions();
	TVertexInstanceAttributesRef<FVector3f> Normals = Attr.GetVertexInstanceNormals();
	TVertexInstanceAttributesRef<FVector2f> UVs = Attr.GetVertexInstanceUVs();
	TPolygonGroupAttributesRef<FName> Slots = Attr.GetPolygonGroupMaterialSlotNames();
	TMap<FIntVector, FVertexID> Welded; // corners in the same place share a vertex, so Nanite can simplify cleanly
	FBox Bounds(ForceInit);

	for (int32 P = 0; P < Parts; P++)
	{
		const int32 NameLen = Int();
		FString MatName; for (int32 I = 0; I < NameLen; I++) MatName.AppendChar((TCHAR)Data[At + I]);
		At += NameLen;
		const int32 VertCount = Int(), TriCount = Int();
		TArray<float> V, N, T; Floats(V, VertCount * 3); Floats(N, VertCount * 3); Floats(T, VertCount * 2);
		TArray<int32> Tris; Tris.SetNumUninitialized(TriCount * 3); FMemory::Memcpy(Tris.GetData(), Data.GetData() + At, (int64)TriCount * 12); At += (int64)TriCount * 12;

		const FName Slot(*MatName);
		const FString MatPath = MaterialPath / (TEXT("M_") + MatName);
		Mesh->GetStaticMaterials().Add(FStaticMaterial(LoadObject<UMaterialInterface>(nullptr, *MatPath), Slot, Slot));
		const FPolygonGroupID Group = Desc->CreatePolygonGroup();
		Slots[Group] = Slot;
		TArray<FVertexID> Ids; Ids.SetNum(VertCount);
		for (int32 I = 0; I < VertCount; I++)
		{
			const FVector3f Pos(V[I * 3], V[I * 3 + 1], V[I * 3 + 2]);
			const FIntVector Key(FMath::RoundToInt32(Pos.X * 50), FMath::RoundToInt32(Pos.Y * 50), FMath::RoundToInt32(Pos.Z * 50));
			if (const FVertexID* Found = Welded.Find(Key)) Ids[I] = *Found;
			else { Ids[I] = Desc->CreateVertex(); Positions[Ids[I]] = Pos; Welded.Add(Key, Ids[I]); }
			Bounds += FVector(Pos);
		}
		for (int32 I = 0; I < TriCount; I++)
		{
			const int32 C[3] = {Tris[I * 3], Tris[I * 3 + 1], Tris[I * 3 + 2]};
			if (Ids[C[0]] == Ids[C[1]] || Ids[C[1]] == Ids[C[2]] || Ids[C[0]] == Ids[C[2]]) continue;
			TArray<FVertexInstanceID> Corners;
			for (int32 K = 0; K < 3; K++)
			{
				const FVertexInstanceID Corner = Desc->CreateVertexInstance(Ids[C[K]]);
				Normals[Corner] = FVector3f(N[C[K] * 3], N[C[K] * 3 + 1], N[C[K] * 3 + 2]);
				UVs.Set(Corner, 0, FVector2f(T[C[K] * 2], T[C[K] * 2 + 1]));
				Corners.Add(Corner);
			}
			Desc->CreateTriangle(Group, Corners);
		}
	}
	Mesh->CommitMeshDescription(0);
	// by reflection, because the way to reach this setting differs between engine versions
	if (FStructProperty* P = FindFProperty<FStructProperty>(UStaticMesh::StaticClass(), TEXT("NaniteSettings"))) P->ContainerPtrToValuePtr<FMeshNaniteSettings>(Mesh)->bEnabled = bNanite;

	Mesh->CreateBodySetup();
	UBodySetup* Body = Mesh->GetBodySetup();
	Body->RemoveSimpleCollision();
	Body->CollisionTraceFlag = Collide == 2 ? CTF_UseComplexAsSimple : CTF_UseSimpleAsComplex;
	if (Collide == 1 || Collide == 3)
	{
		const FVector Size = Collide == 3 ? FVector(34, 34, 400) : Bounds.GetSize();
		FKBoxElem Box(Size.X, Size.Y, Size.Z);
		Box.Center = Collide == 3 ? FVector(0, 0, 200) : Bounds.GetCenter();
		Body->AggGeom.BoxElems.Add(Box);
	}
	Mesh->Build(true);
	Mesh->PostEditChange();
	Mesh->MarkPackageDirty();
	if (bNew) FAssetRegistryModule::AssetCreated(Mesh);
	return Mesh;
#else
	return nullptr;
#endif
}

USkeletalMesh* UCtImport::ImportPerson(const FString& File, const FString& PackagePath, const FString& Name, const FString& MaterialPath, USkeletalMesh* Like)
{
#if WITH_EDITOR
	TArray<uint8> Data;
	if (!Like || !FFileHelper::LoadFileToArray(Data, *File) || Data.Num() < 12 || FMemory::Memcmp(Data.GetData(), "CTP1", 4) != 0) return nullptr;
	int64 At = 4;
	auto Int = [&]() { int32 V = 0; FMemory::Memcpy(&V, Data.GetData() + At, 4); At += 4; return V; };
	auto Text = [&]() { const int32 Len = Int(); FString S; for (int32 I = 0; I < Len; I++) S.AppendChar((TCHAR)Data[At + I]); At += Len; return S; };
	auto Floats = [&](TArray<float>& Out, int32 Count) { Out.SetNumUninitialized(Count); FMemory::Memcpy(Out.GetData(), Data.GetData() + At, (int64)Count * 4); At += (int64)Count * 4; };
	auto Ints = [&](TArray<int32>& Out, int32 Count) { Out.SetNumUninitialized(Count); FMemory::Memcpy(Out.GetData(), Data.GetData() + At, (int64)Count * 4); At += (int64)Count * 4; };
	const int32 Bones = Int(), Parts = Int();
	TMap<FName, FVector> Where;
	for (int32 I = 0; I < Bones; I++) { const FName Bone(*Text()); TArray<float> P; Floats(P, 3); Where.Add(Bone, FVector(P[0], P[1], P[2])); }

	UPackage* Package = CreatePackage(*(PackagePath / Name));
	Package->FullyLoad();
	const bool bNew = FindObject<USkeletalMesh>(Package, *Name) == nullptr;
	USkeletalMesh* Mesh = NewObject<USkeletalMesh>(Package, *Name, RF_Public | RF_Standalone); // over the old one, if there is one
	Mesh->SetSkeleton(Like->GetSkeleton());

	// the joints move to this body's; their directions stay the mannequin's
	FReferenceSkeleton Ref = Like->GetRefSkeleton();
	TArray<FTransform> World;
	{
		FReferenceSkeletonModifier Change(Ref, Mesh->GetSkeleton());
		for (int32 I = 0; I < Ref.GetRawBoneNum(); I++)
		{
			FTransform Local = Ref.GetRawRefBonePose()[I]; const int32 Up = Ref.GetRawParentIndex(I);
			const FVector* P = Where.Find(Ref.GetBoneName(I));
			if (P) Local.SetTranslation(Up < 0 ? *P : World[Up].InverseTransformPosition(*P));
			World.Add(Up < 0 ? Local : Local * World[Up]);
			Change.UpdateRefPoseTransform(I, Local);
		}
	}

	TArray<int32> Used; for (int32 I = 0, N = Int(); I < N; I++) Used.Add(FMath::Max(0, Ref.FindBoneIndex(FName(*Text()))));
	FMeshDescription Desc;
	FSkeletalMeshAttributes Attr(Desc);
	Attr.Register();
	TVertexAttributesRef<FVector3f> Positions = Attr.GetVertexPositions();
	TVertexInstanceAttributesRef<FVector3f> Normals = Attr.GetVertexInstanceNormals();
	TVertexInstanceAttributesRef<FVector2f> UVs = Attr.GetVertexInstanceUVs(); UVs.SetNumChannels(2); // the second one is for hair: how freely it swings, and how near the outside it is
	TPolygonGroupAttributesRef<FName> Slots = Attr.GetPolygonGroupMaterialSlotNames();
	FSkinWeightsVertexAttributesRef Skin = Attr.GetVertexSkinWeights();
	TArray<FSkeletalMaterial> Materials;
	for (int32 P = 0; P < Parts; P++)
	{
		const FString Mat = Text(); int32 VertCount = Int(), TriCount = Int();
		TArray<float> V, N, T, W, Loose, Deep; TArray<int32> B, Tris;
		Floats(V, VertCount * 3); Floats(N, VertCount * 3); Floats(T, VertCount * 2); Ints(B, VertCount * 4); Floats(W, VertCount * 4); Ints(Tris, TriCount * 3);
		Loose.SetNumZeroed(VertCount); Deep.SetNumZeroed(VertCount);
		if (Mat.StartsWith(TEXT("Hair"))) for (int32 I = 0; I < VertCount; I++) { Deep[I] = T[I * 2 + 1]; Loose[I] = Deep[I] * 0.45f; } // strands run from 0 at the root to 1 at the tip
		if (Mat.Contains(TEXT("opacity")))   // hair is lit as one round shape, not strip by strip
		{
			FBox Box(ForceInit); for (int32 I = 0; I < VertCount; I++) Box += FVector(V[I * 3], V[I * 3 + 1], V[I * 3 + 2]);
			const FVector Middle(Box.GetCenter().X, Box.GetCenter().Y, Box.Max.Z - 13);
			for (int32 I = 0; I < VertCount; I++)
			{
				const FVector Out = (FVector(V[I * 3], V[I * 3 + 1], V[I * 3 + 2]) - Middle).GetSafeNormal(); FVector Own(N[I * 3], N[I * 3 + 1], N[I * 3 + 2]); if (FVector::DotProduct(Own, Out) < 0) Own = -Own;
				const FVector To = (Out * 0.7 + Own * 0.3).GetSafeNormal(); N[I * 3] = (float)To.X; N[I * 3 + 1] = (float)To.Y; N[I * 3 + 2] = (float)To.Z;
			}
			// flat strips become a thick head of hair: two more layers further out, and the inner ones lie in their shade
			TArray<float> Lift; Lift.SetNumZeroed(VertCount); const int32 Verts = VertCount, Faces = TriCount;
			for (int32 I = 0; I < Verts; I++)
			{
				const FVector X(V[I * 3], V[I * 3 + 1], V[I * 3 + 2]); Loose[I] = (float)FMath::Clamp((FVector::Dist(X, Middle) - 10.5) / 16, 0.0, 1.0);
				Lift[I] = (float)FMath::Clamp((Box.Max.Y - 2 - X.Y) / 4, 0.0, 1.0); Deep[I] = 1 - 0.8f * Lift[I]; // not the lashes and the hairline
			}
			for (int32 Layer = 1; Layer < 3; Layer++)
			{
				const int32 First = VertCount; VertCount += Verts;
				for (int32 I = 0; I < Verts; I++)
				{
					const float Out = Layer * (0.28f + 0.55f * Loose[I]) * Lift[I]; for (int32 K = 0; K < 3; K++) { V.Add(V[I * 3 + K] + N[I * 3 + K] * Out); } for (int32 K = 0; K < 3; K++) N.Add(float(N[I * 3 + K]));
					T.Add(T[I * 2] + Layer * 0.0035f * Lift[I]); T.Add(float(T[I * 2 + 1])); for (int32 K = 0; K < 4; K++) { B.Add(int32(B[I * 4 + K])); W.Add(float(W[I * 4 + K])); }
					Loose.Add(float(Loose[I])); Deep.Add(FMath::Lerp(1.f, Layer == 1 ? 0.6f : 1.f, Lift[I]));
				}
				for (int32 I = 0; I < Faces; I++) if (Lift[Tris[I * 3]] > 0.3f && Lift[Tris[I * 3 + 1]] > 0.3f && Lift[Tris[I * 3 + 2]] > 0.3f) { for (int32 K = 0; K < 3; K++) Tris.Add(Tris[I * 3 + K] + First); TriCount++; }
			}
		}
		const FName Slot(*Mat);
		Materials.Add(FSkeletalMaterial(LoadObject<UMaterialInterface>(nullptr, *(MaterialPath / (TEXT("M_") + Mat))), true, false, Slot, Slot));
		const FPolygonGroupID Group = Desc.CreatePolygonGroup(); Slots[Group] = Slot;
		TArray<FVertexID> Ids;
		for (int32 I = 0; I < VertCount; I++)
		{
			const FVertexID Id = Desc.CreateVertex(); Ids.Add(Id);
			Positions[Id] = FVector3f(V[I * 3], V[I * 3 + 1], V[I * 3 + 2]);
			TArray<UE::AnimationCore::FBoneWeight> Pull;
			for (int32 K = 0; K < 4; K++) if (W[I * 4 + K] > 0.001f) Pull.Add(UE::AnimationCore::FBoneWeight((FBoneIndexType)Used[B[I * 4 + K]], W[I * 4 + K]));
			Skin.Set(Id, Pull);
		}
		for (int32 I = 0; I < TriCount; I++)
		{
			TArray<FVertexInstanceID> Corners;
			for (int32 K = 0; K < 3; K++)
			{
				const int32 C = Tris[I * 3 + K]; const FVertexInstanceID Corner = Desc.CreateVertexInstance(Ids[C]);
				Normals[Corner] = FVector3f(N[C * 3], N[C * 3 + 1], N[C * 3 + 2]); UVs.Set(Corner, 0, FVector2f(T[C * 2], T[C * 2 + 1])); UVs.Set(Corner, 1, FVector2f(Loose[C], Deep[C])); Corners.Add(Corner);
			}
			Desc.CreateTriangle(Group, Corners);
		}
	}
	FStaticToSkeletalMeshConverter::FInitializationParams How; How.Materials = Materials;
	TArray<const FMeshDescription*> Lods; Lods.Add(&Desc);
	if (!FStaticToSkeletalMeshConverter::InitializeSkeletalMeshFromMeshDescriptions(Mesh, Lods, Ref, How)) return nullptr;
	Mesh->SetPhysicsAsset(Like->GetPhysicsAsset()); // lets them fall over; the mannequin's corrective animation is left out on purpose
	Mesh->MarkPackageDirty();
	if (bNew) FAssetRegistryModule::AssetCreated(Mesh);
	return Mesh;
#else
	return nullptr;
#endif
}
