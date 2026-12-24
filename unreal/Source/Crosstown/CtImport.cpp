#include "CtImport.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "PhysicsEngine/BodySetup.h"
#if WITH_EDITOR
#include "AssetRegistry/AssetRegistryModule.h"
#include "MeshDescription.h"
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
