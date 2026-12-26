#include "CtCity.h"
#include "CtCar.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/BoxComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "Kismet/GameplayStatics.h"
#include "Kismet/KismetMaterialLibrary.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialParameterCollection.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

ACtCity::ACtCity()
{
	PrimaryActorTick.bCanEverTick = true;
	RootComponent = CreateDefaultSubobject<USceneComponent>("Root");
	RootComponent->SetMobility(EComponentMobility::Static);
}

UInstancedStaticMeshComponent* ACtCity::Add(const FString& Mesh, const FString& Suffix, const TArray<FTransform>& Where, const TArray<FVector3f>& Tint, int32 Collide)
{
	UStaticMesh* Asset = LoadObject<UStaticMesh>(nullptr, *(TEXT("/Game/City/Meshes/") + Mesh));
	if (!Asset || Where.IsEmpty()) { UE_LOG(LogTemp, Error, TEXT("Crosstown: missing mesh %s. Run Setup.bat first."), *Mesh); return nullptr; }
	const bool bMoves = Mesh.StartsWith(TEXT("SM_Car")) || Mesh.StartsWith(TEXT("SM_Wheel"));
	UInstancedStaticMeshComponent* C = NewObject<UInstancedStaticMeshComponent>(this, FName(*(Mesh + Suffix)));
	C->SetMobility(bMoves ? EComponentMobility::Movable : EComponentMobility::Static);
	C->SetStaticMesh(Asset);
	C->NumCustomDataFloats = 4;   // a tint, and which shop it is on the street floor
	C->SetCollisionProfileName(Collide ? TEXT("BlockAll") : TEXT("NoCollision"));
	if (Mesh == TEXT("SM_Turf")) { C->SetCullDistances(2600, 4200); C->SetCastShadow(false); C->bAffectDistanceFieldLighting = false; C->bAffectDynamicIndirectLighting = false; }
	C->SetupAttachment(RootComponent);
	C->AddInstances(Where, false);
	for (int32 I = 0; I < Tint.Num(); I++) for (int32 K = 0; K < 3; K++) C->SetCustomDataValue(I, K, Tint[I][K], false);
	C->RegisterComponent();
	Placed.Add(FName(*(Mesh + Suffix)), C);
	return C;
}

void ACtCity::Stand(const TArray<FTransform>& Where, const TArray<FVector3f>& Tint)
{
	for (int32 I = 0; I < Where.Num(); I++)
	{
		const FVector P = Where[I].GetLocation(); float Gap = 1e9f;
		for (int32 K = 0; K < Where.Num(); K++) if (K != I) Gap = FMath::Min(Gap, (float)FVector::DistSquared2D(P, Where[K].GetLocation()));
		// the same car every time you come back
		const float Roll = FMath::Frac(FMath::Abs(FMath::Sin(P.X * 0.0129898 + P.Y * 0.078233) * 43758.5453));
		FCtStanding S; S.Kind = ACtCar::Pick(Roll, true, Gap < 585.f * 585.f); S.Where = Where[I]; S.Paint = FLinearColor(Tint[I].X, Tint[I].Y, Tint[I].Z); S.First = StandParts.Num();
		for (int32 K = 0; K < 6; K++) if (UStaticMesh* Mesh = ACtCar::Part(S.Kind, K))
		{
			UStaticMeshComponent* C = NewObject<UStaticMeshComponent>(this);
			C->SetMobility(EComponentMobility::Static); C->SetStaticMesh(Mesh); C->SetupAttachment(RootComponent); C->SetWorldTransform(Where[I]);
			C->SetCollisionProfileName(K ? TEXT("NoCollision") : TEXT("BlockAll")); if (!K) C->SetCollisionResponseToChannel(ECC_Camera, ECR_Ignore);
			if (K == 1) { C->SetCastShadow(false); C->SetCullDistance(9000); }
			if (K == 0)
			{
				const int32 Slot = C->GetMaterialIndex(TEXT("veh_carPaint")); const FString Key = S.Kind + S.Paint.ToString();
				if (Slot >= 0 && !Coats.Contains(Key)) { UMaterialInstanceDynamic* M = UMaterialInstanceDynamic::Create(C->GetMaterial(Slot), this); ACtCar::Spray(M, S.Paint); Coats.Add(Key, M); }
				if (Slot >= 0) C->SetMaterial(Slot, Coats[Key]);
			}
			C->RegisterComponent(); StandParts.Add(C); S.Parts++;
		}
		Standing.Add(S);
	}
}

bool ACtCity::Build(int32 InPlace)
{
	Place = InPlace; const FString Folder = FPaths::ProjectContentDir() / FString::Printf(TEXT("Data/place%d"), Place);
	TArray<uint8> Data; FString Text;
	if (!FFileHelper::LoadFileToArray(Data, *(Folder + TEXT(".bin"))) || !FFileHelper::LoadFileToString(Text, *(Folder + TEXT(".json")))) return false;
	TSharedPtr<FJsonObject> Json;
	if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Json) || !Json.IsValid()) return false;
	Grid.NX = (int)Json->GetNumberField(TEXT("nx")); Grid.NY = (int)Json->GetNumberField(TEXT("ny"));
	Grid.BlockX = Json->GetNumberField(TEXT("blockX")); Grid.BlockY = Json->GetNumberField(TEXT("blockY")); Grid.Road = Json->GetNumberField(TEXT("road"));
	LimitX = (float)Json->GetNumberField(TEXT("limitX")); LimitY = (float)Json->GetNumberField(TEXT("limitY"));
	const double Curb = Json->GetNumberField(TEXT("curb"));
	for (const TSharedPtr<FJsonValue>& V : Json->GetArrayField(TEXT("spots")))
	{
		const TSharedPtr<FJsonObject> O = V->AsObject(); FCtSpot S;
		S.Kind = O->GetStringField(TEXT("kind")); S.Name = O->GetStringField(TEXT("name")); S.At = FVector(O->GetNumberField(TEXT("x")), O->GetNumberField(TEXT("y")), O->HasField(TEXT("z")) ? O->GetNumberField(TEXT("z")) : Curb);
		if (O->HasField(TEXT("kx"))) { S.bShop = true; S.Keeper = FVector(O->GetNumberField(TEXT("kx")), O->GetNumberField(TEXT("ky")), Curb); S.Facing = (float)O->GetNumberField(TEXT("kyaw")); }
		Spots.Add(S);
	}
	for (const TSharedPtr<FJsonValue>& V : Json->GetArrayField(TEXT("exits"))) { const TArray<TSharedPtr<FJsonValue>>& A = V->AsArray(); FCtExit E; E.At = FVector(A[0]->AsNumber(), A[1]->AsNumber(), 0); E.Out = FVector(A[2]->AsNumber(), A[3]->AsNumber(), 0); Exits.Add(E); }
	for (const TSharedPtr<FJsonValue>& V : Json->GetArrayField(TEXT("goods"))) { const TArray<TSharedPtr<FJsonValue>>& A = V->AsArray(); FCtShown G; G.Good = (int32)A[0]->AsNumber(); G.Stand = FVector(A[1]->AsNumber(), A[2]->AsNumber(), Curb); G.At = FVector(A[3]->AsNumber(), A[4]->AsNumber(), Curb + 96); Shown.Add(G); }
	for (const TSharedPtr<FJsonValue>& V : Json->GetArrayField(TEXT("lamps"))) { const TArray<TSharedPtr<FJsonValue>>& A = V->AsArray(); LampAt.Add(FVector(A[0]->AsNumber(), A[1]->AsNumber(), A[2]->AsNumber())); }

	int64 At = 4;
	auto Int = [&]() { int32 X = 0; FMemory::Memcpy(&X, Data.GetData() + At, 4); At += 4; return X; };
	const int32 Kinds = Int(); const bool bPack = ACtCar::Pick(0, true) != TEXT("SM_CarHatch");
	for (int32 K = 0; K < Kinds; K++)
	{
		const int32 Len = Int(); FString Name; for (int32 I = 0; I < Len; I++) Name.AppendChar((TCHAR)Data[At + I]);
		At += Len;
		const int32 Count = Int(), Collide = Int();
		TArray<FTransform> Where[2]; TArray<FVector3f> Tint[2];
		for (int32 I = 0; I < Count; I++)
		{
			float R[10]; FMemory::Memcpy(R, Data.GetData() + At, 40); At += 40;
			// signals facing north-south and east-west change at different times, so they are two groups
			const int32 Side = Name == TEXT("SM_Signal") && FMath::Abs(FMath::Sin(FMath::DegreesToRadians(R[3]))) > 0.5f ? 1 : 0;
			Where[Side].Add(FTransform(FRotator(0, R[3], 0), FVector(R[0], R[1], R[2]), FVector(R[4], R[5], R[6])));
			Tint[Side].Add(FVector3f(R[7], R[8], R[9]));
		}
		if (bPack && Name == TEXT("SM_WheelHatch")) continue; // the pack's cars bring their own wheels
		if (bPack && Name == TEXT("SM_CarHatch")) { Stand(Where[0], Tint[0]); continue; }
		for (int32 Side = 0; Side < 2; Side++) if (Where[Side].Num())
		{
			UInstancedStaticMeshComponent* C = Add(Name, Side ? TEXT("_NS") : TEXT(""), Where[Side], Tint[Side], Collide);
			if (!C) return false;
			if (Name == TEXT("SM_Signal")) for (const TCHAR* Slot : {TEXT("SignalGreen"), TEXT("SignalAmber"), TEXT("SignalRed")}) Lights.Add(C->CreateDynamicMaterialInstance(C->GetMaterialIndex(Slot)));
		}
	}
	// shops are dealt like cards along each street, so the same one never comes twice close together
	{
		struct FFront { UInstancedStaticMeshComponent* C; int32 I, X, Y, Row; double Along; };
		TArray<FFront> Fronts;
		for (const auto& Pair : Placed) if (Pair.Key.ToString().EndsWith(TEXT("_G")) || Pair.Key.ToString().EndsWith(TEXT("_D"))) for (int32 I = 0; I < Pair.Value->GetInstanceCount(); I++)
		{
			FTransform T; if (!Pair.Value->GetInstanceTransform(I, T, true)) break;
			const FVector X = T.GetRotation().GetForwardVector(), P = T.GetLocation(); FFront F;
			F.C = Pair.Value; F.I = I; F.X = FMath::RoundToInt32(X.X * 4); F.Y = FMath::RoundToInt32(X.Y * 4); F.Row = FMath::RoundToInt32((P.X * X.Y - P.Y * X.X) / 100); F.Along = FVector::DotProduct(P, X); Fronts.Add(F);
		}
		Fronts.Sort([](const FFront& A, const FFront& B) { if (A.X != B.X) return A.X < B.X; if (A.Y != B.Y) return A.Y < B.Y; if (A.Row != B.Row) return A.Row < B.Row; return A.Along < B.Along; });
		FRandomStream Luck(1984); TArray<int32> Deck; for (int32 I = 0; I < 32; I++) Deck.Add(I);
		for (const FFront& F : Fronts) { const int32 Pick = Luck.RandRange(0, 15), Card = Deck[Pick]; Deck.RemoveAt(Pick); Deck.Add(Card); F.C->SetCustomDataValue(F.I, 3, (Card + Luck.FRandRange(0.08f, 0.92f)) / 32, false); }   // one of the 16 seen longest ago
		for (const FFront& F : Fronts) F.C->MarkRenderStateDirty();
	}
	// invisible edges: past the barriers, along the shoreline and round the pier
	for (const TSharedPtr<FJsonValue>& V : Json->GetArrayField(TEXT("walls")))
	{
		const TArray<TSharedPtr<FJsonValue>>& A = V->AsArray(); const double X0 = A[0]->AsNumber(), Y0 = A[1]->AsNumber(), X1 = A[2]->AsNumber(), Y1 = A[3]->AsNumber();
		UBoxComponent* Wall = NewObject<UBoxComponent>(this);
		Wall->SetBoxExtent(FVector((X1 - X0) / 2, (Y1 - Y0) / 2, 3000));
		Wall->SetCollisionProfileName(TEXT("BlockAll")); Wall->SetCollisionResponseToChannel(ECC_Visibility, ECR_Ignore); Wall->SetCollisionResponseToChannel(ECC_Camera, ECR_Ignore);
		Wall->SetupAttachment(RootComponent);
		Wall->SetRelativeLocation(FVector((X0 + X1) / 2, (Y0 + Y1) / 2, 0));
		Wall->RegisterComponent();
	}
	if (UStaticMesh* Ring = LoadObject<UStaticMesh>(nullptr, TEXT("/Game/City/Meshes/SM_Marker"))) for (const FCtSpot& S : Spots) if (S.Name.Len() && !S.bShop) // a shop has its sign and its keeper
	{
		UStaticMeshComponent* M = NewObject<UStaticMeshComponent>(this);
		M->SetStaticMesh(Ring); M->SetCollisionEnabled(ECollisionEnabled::NoCollision); M->SetCastShadow(false);
		M->SetupAttachment(RootComponent); M->SetWorldLocation(S.At); M->RegisterComponent(); Markers.Add(M);
		if (UMaterialInstanceDynamic* D = M->CreateDynamicMaterialInstance(0)) D->SetVectorParameterValue(TEXT("Paint"), S.Kind == TEXT("dealer") ? FLinearColor(0.1f, 0.9f, 0.25f) : S.Kind == TEXT("metro") ? FLinearColor(1, 0.06f, 0.05f) : FLinearColor(1, 0.45f, 0.06f));
	}
	for (const FCtSpot& S : Spots) if (S.bShop) // shops are lit day and night
	{
		UPointLightComponent* L = NewObject<UPointLightComponent>(this);
		L->SetMobility(EComponentMobility::Movable); L->SetIntensityUnits(ELightUnits::Candelas); L->SetIntensity(7); L->SetLightColor(FLinearColor(1, 0.93f, 0.84f)); L->SetAttenuationRadius(900); L->SetCastShadows(false);
		L->SetupAttachment(RootComponent); L->SetWorldLocation(S.At + FVector(0, 0, 300)); L->RegisterComponent();
	}
	// a pool of real lights that follows the player; the lamps further away only glow
	for (int32 I = 0; I < 36; I++)
	{
		USpotLightComponent* L = NewObject<USpotLightComponent>(this);
		L->SetMobility(EComponentMobility::Movable);
		L->SetIntensityUnits(ELightUnits::Candelas);
		L->SetIntensity(0); L->SetLightColor(FLinearColor(1, 0.68f, 0.38f)); L->SetAttenuationRadius(2600); L->SetOuterConeAngle(72); L->SetInnerConeAngle(30); L->SetCastShadows(I < 4);
		L->SetVolumetricScatteringIntensity(2.2f);
		L->SetupAttachment(RootComponent); L->SetWorldRotation(FRotator(-90, 0, 0)); L->RegisterComponent(); Lamps.Add(L);
	}
	return true;
}

const FCtSpot* ACtCity::Spot(const FString& Kind) const { return Spots.FindByPredicate([&](const FCtSpot& S) { return S.Kind == Kind; }); }
const FCtSpot* ACtCity::SpotNear(const FVector& P, float Range) const
{
	return Spots.FindByPredicate([&](const FCtSpot& S) { return S.Name.Len() && FVector::Dist2D(S.At, P) < Range; });
}

const FCtShown* ACtCity::ShownNear(const FVector& P, float Range) const
{
	const FCtShown* Best = nullptr; double D = Range;
	for (const FCtShown& S : Shown) { const double X = FVector::Dist2D(S.Stand, P); if (X < D) { D = X; Best = &S; } }
	return Best;
}
const FCtExit* ACtCity::ExitAt(const FVector& P) const
{
	return Exits.FindByPredicate([&](const FCtExit& E) { const FVector D = P - E.At; return FVector::DotProduct(D, E.Out) > 0 && FMath::Abs(D.X * E.Out.Y - D.Y * E.Out.X) < 1100; });
}

bool ACtCity::FindParked(const FVector& P, float Range, FCtParked& Out) const
{
	float Best = Range;
	for (const TCHAR* Kind : {TEXT("SM_CarHatch")})
	{
		const TObjectPtr<UInstancedStaticMeshComponent>* C = Placed.Find(Kind);
		if (!C) continue;
		for (int32 I : (*C)->GetInstancesOverlappingSphere(P, Range + 300, true))
		{
			FTransform T; (*C)->GetInstanceTransform(I, T, true);
			const float D = FVector::Dist2D(T.GetLocation(), P);
			if (D > Best || T.GetLocation().Z < -500) continue;
			Best = D; Out.Mesh = Kind; Out.Index = I; Out.Where = T;
			const TArray<float>& V = (*C)->PerInstanceSMCustomData; Out.Paint = FLinearColor(V[I * 3], V[I * 3 + 1], V[I * 3 + 2]);
		}
	}
	for (int32 I = 0; I < Standing.Num(); I++)
	{
		const float D = FVector::Dist2D(Standing[I].Where.GetLocation(), P);
		if (D < Best && Standing[I].Parts) { Best = D; Out.Mesh = Standing[I].Kind; Out.Index = I; Out.Where = Standing[I].Where; Out.Paint = Standing[I].Paint; }
	}
	return Out.Index >= 0;
}
bool ACtCity::ShopWindow(const FVector& P, int32 Nth, FVector& Stand, FVector& Glass) const
{
	TArray<TPair<double, FTransform>> Found;
	for (const auto& Pair : Placed) for (const TCHAR* K : { TEXT("SM_Brick_G"), TEXT("SM_Stucco_G"), TEXT("SM_Deco_G") })
		if (Pair.Value && Pair.Key.ToString().StartsWith(K)) for (int32 I = 0; I < Pair.Value->GetInstanceCount(); I++)
		{
			FTransform T; if (!Pair.Value->GetInstanceTransform(I, T, true)) break;
			const double D = FVector::Dist2D(T.GetLocation(), P); if (D < 30000 && FMath::Abs(T.GetLocation().Z - P.Z) < 400) Found.Add(TPair<double, FTransform>(D, T));
		}
	Found.Sort([](const TPair<double, FTransform>& A, const TPair<double, FTransform>& B) { return A.Key < B.Key; });
	if (!Found.IsValidIndex(Nth)) return false;
	const FTransform& T = Found[Nth].Value; Glass = T.TransformPosition(FVector(160, 0, 200));
	for (const double Side : { -1.0, 1.0 })   // the street side is the one with no roof over it
	{
		Stand = Glass + T.GetRotation().GetRightVector() * Side * 330; FHitResult H;
		if (GetWorld()->LineTraceSingleByChannel(H, Stand + FVector(0, 0, 25000), Stand - FVector(0, 0, 500), ECC_Visibility, FCollisionQueryParams(SCENE_QUERY_STAT(CtRoof), true, nullptr)) && H.ImpactPoint.Z < Glass.Z) return true;
	}
	return false;
}
void ACtCity::TakeParked(const FCtParked& Car)
{
	if (Car.Mesh.StartsWith(TEXT("veh")))
	{
		FCtStanding& S = Standing[Car.Index];
		for (int32 I = 0; I < S.Parts; I++) if (UStaticMeshComponent* C = StandParts[S.First + I]) { C->DestroyComponent(); StandParts[S.First + I] = nullptr; }
		S.Parts = 0; return;
	}
	const FTransform Gone(FRotator::ZeroRotator, FVector(0, 0, -9000), FVector(0.01));
	Placed[FName(*Car.Mesh)]->UpdateInstanceTransform(Car.Index, Gone, true, true, true);
	for (const TCHAR* Kind : {TEXT("SM_WheelHatch")}) if (const TObjectPtr<UInstancedStaticMeshComponent>* W = Placed.Find(Kind))
		for (int32 I : (*W)->GetInstancesOverlappingSphere(Car.Where.GetLocation(), 250, true))
		{
			FTransform T; (*W)->GetInstanceTransform(I, T, true);
			const FVector L = Car.Where.InverseTransformPosition(T.GetLocation());
			if (FMath::Abs(L.X) < 175 && FMath::Abs(L.Y) < 115) (*W)->UpdateInstanceTransform(I, Gone, true, true, true);
		}
}

void ACtCity::SetNight(float Night)
{
	NightNow = Night;
	if (UMaterialParameterCollection* M = LoadObject<UMaterialParameterCollection>(nullptr, TEXT("/Game/City/MPC_City"))) UKismetMaterialLibrary::SetScalarParameterValue(this, M, TEXT("Night"), Night);
}

void ACtCity::Tick(float Dt)
{
	Super::Tick(Dt);
	Clock += Dt;
	for (int32 I = 0; I < Lights.Num(); I++) if (Lights[I]) Lights[I]->SetScalarParameterValue(TEXT("Glow"), Ct::Signal(Clock, I / 3) == I % 3 ? 14.f : 0.05f);
	const float Pulse = 1 + 0.06f * FMath::Sin(Clock * 3);
	for (UStaticMeshComponent* M : Markers) M->SetWorldScale3D(FVector(Pulse, Pulse, 1));
	LampTimer -= Dt;
	APawn* P = UGameplayStatics::GetPlayerPawn(this, 0);
	if (LampTimer > 0 || !P) return;
	LampTimer = 0.5f;
	const FVector Eye = P->GetActorLocation() + P->GetControlRotation().Vector() * 2500;
	TArray<TPair<float, int32>> Near;
	for (int32 I = 0; I < LampAt.Num(); I++) { const float D = FVector::DistSquared2D(LampAt[I], Eye); if (D < FMath::Square(15000.f)) Near.Add({D, I}); }
	Near.Sort([](const TPair<float, int32>& A, const TPair<float, int32>& B) { return A.Key < B.Key; });
	for (int32 I = 0; I < Lamps.Num(); I++)
	{
		const bool bOn = NightNow > 0.05f && I < Near.Num();
		Lamps[I]->SetVisibility(bOn);
		if (bOn) { Lamps[I]->SetWorldLocation(LampAt[Near[I].Value]); Lamps[I]->SetIntensity(55 * NightNow * FMath::Clamp((float)FMath::Square(LampAt[Near[I].Value].Z / 830), 0.35f, 1.f)); /* low lanterns need less */ }
	}
}
