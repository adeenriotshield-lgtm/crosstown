#include "CtCar.h"
#include "CtCity.h"
#include "CtNpc.h"
#include "CtGameMode.h"
#include "Camera/CameraComponent.h"
#include "Components/AudioComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Engine/OverlapResult.h"
#include "GameFramework/SpringArmComponent.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/PackageName.h"
#include "Engine/Texture2D.h"
#include "StaticMeshResources.h"
#include "UObject/StrongObjectPtr.h"
#include "PhysicsEngine/BodySetup.h"
#include "Materials/MaterialInstanceDynamic.h"

static const float Reach = 45.f; // Reach: how far a wheel can hang below its top position, plus rest travel

// City Sample Vehicles: how often each one is seen in traffic and parked
struct FCtModel { const TCHAR* Id; const TCHAR* Folder; int32 Traffic, Parked; bool bShort; };
static const FCtModel Models[] = {
	{TEXT("vehVan_vehicle01"), TEXT("vehicle01_Van"), 2, 2, false}, {TEXT("vehCar_vehicle02"), TEXT("vehicle02_Car"), 3, 3, false}, {TEXT("vehCar_vehicle03"), TEXT("vehicle03_Car"), 3, 3, false},
	{TEXT("vehTruck_vehicle04"), TEXT("vehicle04_Truck"), 2, 2, false}, {TEXT("vehCar_vehicle05"), TEXT("vehicle05_Car"), 4, 4, true}, {TEXT("vehCar_vehicle06"), TEXT("vehicle06_Car"), 1, 1, true},
	{TEXT("vehCar_vehicle07"), TEXT("vehicle07_Car"), 4, 4, true}, {TEXT("vehVan_vehicle09"), TEXT("vehicle09_Van"), 1, 0, false}, {TEXT("vehCar_vehicle12"), TEXT("vehicle12_Car"), 2, 0, false}, {TEXT("vehCar_vehicle13"), TEXT("vehicle13_Car"), 0, 0, false}};

static bool HasPack()
{
	static const bool bHas = FPackageName::DoesPackageExist(TEXT("/Game/CitySampleVehicles/vehicle05_Car/Mesh/SM_vehCar_vehicle05_No_Wheel"));
	return bHas;
}
FString ACtCar::Pick(float Roll, bool bParked, bool bShort)
{
	if (!HasPack()) return TEXT("SM_CarHatch");
	int32 All = 0; for (const FCtModel& M : Models) if (!bShort || M.bShort) All += bParked ? M.Parked : M.Traffic;
	int32 Left = FMath::Clamp((int32)(Roll * All), 0, All - 1);
	for (const FCtModel& M : Models) if (!bShort || M.bShort) { Left -= bParked ? M.Parked : M.Traffic; if (Left < 0) return M.Id; }
	return Models[4].Id;
}
void ACtCar::Spray(UMaterialInstanceDynamic* Coat, const FLinearColor& Paint)
{	// the pack picks its paint from a colour chart, so it gets a chart with one colour on it
	static TMap<FString, TStrongObjectPtr<UTexture2D>> Charts; const FString Key = Paint.ToString();
	TStrongObjectPtr<UTexture2D>& Chart = Charts.FindOrAdd(Key);
	if (!Chart.IsValid())
	{
		UTexture2D* T = UTexture2D::CreateTransient(4, 4, PF_FloatRGBA); if (!T) return;
		T->SRGB = false; T->Filter = TF_Nearest; T->NeverStream = true;
		FFloat16Color* To = static_cast<FFloat16Color*>(T->GetPlatformData()->Mips[0].BulkData.Lock(LOCK_READ_WRITE)); for (int32 I = 0; I < 16; I++) To[I] = FFloat16Color(Paint);
		T->GetPlatformData()->Mips[0].BulkData.Unlock(); T->UpdateResource(); Chart.Reset(T);
	}
	Coat->SetTextureParameterValue(TEXT("Paint Var Tex"), Chart.Get()); Coat->SetVectorParameterValue(TEXT("BaseColor"), Paint);
}
/** Where the headlights are: the middle of the clear glass at the front, on the right. */
static FVector FrontLamp(const FString& Kind, const UStaticMesh* Glass, float Nose, float Half)
{
	static TMap<FString, FVector> Known; if (const FVector* P = Known.Find(Kind)) return *P;
	FVector At(Nose - 22, Half * 0.72f, 70);
	const FStaticMeshRenderData* D = Glass ? Glass->GetRenderData() : nullptr;
	if (D && D->LODResources.Num())
	{
		const FStaticMeshLODResources& L = D->LODResources[0]; const FPositionVertexBuffer& V = L.VertexBuffers.PositionVertexBuffer; FBox B(ForceInit);
		if (V.GetVertexData()) for (const FStaticMeshSection& S : L.Sections)
		{
			const FString Slot = Glass->GetStaticMaterials().IsValidIndex(S.MaterialIndex) ? Glass->GetStaticMaterials()[S.MaterialIndex].MaterialSlotName.ToString() : FString();
			if (Slot == TEXT("veh_glass_inner") || Slot == TEXT("veh_glass")) for (uint32 I = S.MinVertexIndex; I <= S.MaxVertexIndex && I < V.GetNumVertices(); I++) { const FVector P(V.VertexPosition(I)); if (P.X > Nose * 0.72f && P.Y > Half * 0.35f && P.Z > 48 && P.Z < 125) B += P; }
		}
		if (B.IsValid) { At = B.GetCenter(); At.X = FMath::Min(At.X, B.Max.X - 9); }
	}
	return Known.Add(Kind, At);
}
FString ACtCar::Cop() { return HasPack() ? TEXT("vehCar_vehicle13") : TEXT("SM_CarPolice"); }
UStaticMesh* ACtCar::Part(const FString& Kind, int32 Which)
{
	if (!HasPack()) return nullptr;
	static const TCHAR* Names[] = {TEXT("SM_%s_No_Wheel"), TEXT("SM_All_Trans_%s"), TEXT("SM_Wheel_Front_L_%s"), TEXT("SM_Wheel_Front_R_%s"), TEXT("SM_Wheel_Rear_L_%s"), TEXT("SM_Wheel_Rear_R_%s")};
	for (const FCtModel& M : Models) if (Kind == M.Id)
	{
		UStaticMesh* Mesh = LoadObject<UStaticMesh>(nullptr, *FString::Printf(TEXT("/Game/CitySampleVehicles/%s/Mesh/%s"), M.Folder, *FString(Names[Which]).Replace(TEXT("%s"), M.Id)));
		if (Mesh && Which == 0)
		{	// the pack's bodies have nothing solid in them: a box for the lower half and one for the cabin
			if (!Mesh->GetBodySetup()) Mesh->CreateBodySetup();
			UBodySetup* B = Mesh->GetBodySetup();
			if (B && B->AggGeom.GetElementCount() == 0)
			{
				const FBox S = Mesh->GetBoundingBox(); const float L = S.GetSize().X, W = S.GetSize().Y * 0.86f, Low = S.Min.Z + 10, High = S.Max.Z, Mid = Low + (High - Low) * 0.52f; const bool bVan = Kind.StartsWith(TEXT("vehVan"));
				FKBoxElem Lower(L, W, Mid - Low); Lower.Center = FVector((S.Min.X + S.Max.X) / 2, 0, (Low + Mid) / 2); B->AggGeom.BoxElems.Add(Lower);
				FKBoxElem Cabin(L * (bVan ? 0.8f : 0.5f), W * 0.86f, High - Mid); Cabin.Center = FVector((S.Min.X + S.Max.X) / 2 - L * 0.05f, 0, (High + Mid) / 2); B->AggGeom.BoxElems.Add(Cabin);
				B->CollisionTraceFlag = CTF_UseSimpleAsComplex; B->InvalidatePhysicsData(); B->CreatePhysicsMeshes();
			}
		}
		return Mesh;
	}
	return nullptr;
}

ACtCar::ACtCar()
{
	PrimaryActorTick.bCanEverTick = true;
	Body = CreateDefaultSubobject<UStaticMeshComponent>("Body");
	RootComponent = Body;
	Body->SetCollisionProfileName(TEXT("PhysicsActor"));
	Body->SetCollisionResponseToChannel(ECC_Camera, ECR_Ignore);
	Body->SetLinearDamping(0.05f); Body->SetAngularDamping(1.2f);
	for (int32 I = 0; I < 4; I++)
	{
		UStaticMeshComponent* W = CreateDefaultSubobject<UStaticMeshComponent>(*FString::Printf(TEXT("Wheel%d"), I));
		W->SetupAttachment(Body); W->SetCollisionEnabled(ECollisionEnabled::NoCollision); Wheels.Add(W);
	}
	for (int32 I = 0; I < 2; I++)
	{
		USpotLightComponent* L = CreateDefaultSubobject<USpotLightComponent>(*FString::Printf(TEXT("Beam%d"), I));
		L->SetupAttachment(Body); L->SetRelativeLocation(FVector(225, I ? 62 : -62, 72)); L->SetRelativeRotation(FRotator(-5, 0, 0));
		L->SetIntensityUnits(ELightUnits::Candelas); L->SetIntensity(300); L->SetAttenuationRadius(6000); L->SetOuterConeAngle(30); L->SetInnerConeAngle(6); L->SetVolumetricScatteringIntensity(0.35f); L->SetSpecularScale(0.35f); L->SetLightColor(FLinearColor(1, 0.93f, 0.8f)); L->SetCastShadows(false); L->SetVisibility(false);
		Beams.Add(L);
	}
	Tail = CreateDefaultSubobject<UPointLightComponent>("Tail");
	Tail->SetupAttachment(Body); Tail->SetRelativeLocation(FVector(-250, 0, 62)); Tail->SetIntensityUnits(ELightUnits::Candelas); Tail->SetIntensity(0); Tail->SetAttenuationRadius(900); Tail->SetLightColor(FLinearColor(1, 0.03f, 0.015f)); Tail->SetCastShadows(false); Tail->SetVisibility(false);
	Glass = CreateDefaultSubobject<UStaticMeshComponent>("Glass");
	Glass->SetupAttachment(Body); Glass->SetCollisionEnabled(ECollisionEnabled::NoCollision); Glass->SetCastShadow(false); Glass->SetCullDistance(14000);
	for (int32 I = 0; I < 2; I++)
	{
		UStaticMeshComponent* B = CreateDefaultSubobject<UStaticMeshComponent>(*FString::Printf(TEXT("Bulb%d"), I));
		B->SetupAttachment(Body); B->SetCollisionEnabled(ECollisionEnabled::NoCollision); B->SetCastShadow(false); B->SetVisibility(false); B->SetRelativeScale3D(FVector(0.05f, 0.1f, 0.1f)); Bulbs.Add(B);
	}
	Beacon = CreateDefaultSubobject<UPointLightComponent>("Beacon");
	Beacon->SetupAttachment(Body); Beacon->SetRelativeLocation(FVector(0, 0, 200)); Beacon->SetIntensityUnits(ELightUnits::Candelas); Beacon->SetIntensity(45); Beacon->SetAttenuationRadius(1600); Beacon->SetCastShadows(false); Beacon->SetVisibility(false);
	Arm = CreateDefaultSubobject<USpringArmComponent>("Arm");
	Arm->SetupAttachment(Body); Arm->SetRelativeLocation(FVector(0, 0, 130)); Arm->TargetArmLength = 620; Arm->bUsePawnControlRotation = true;
	Arm->bEnableCameraLag = true; Arm->CameraLagSpeed = 14; Arm->ProbeSize = 14;
	Camera = CreateDefaultSubobject<UCameraComponent>("Camera");
	Camera->SetupAttachment(Arm); Camera->SetFieldOfView(80);
	bUseControllerRotationYaw = false;
	AutoPossessAI = EAutoPossessAI::Disabled;
}

void ACtCar::Setup(ACtCity* InCity, const FString& Mesh, const FLinearColor& Paint, ECtDriver InDriver)
{
	City = InCity; Driver = InDriver;
	Kind = Mesh; Colour = Paint; TailNow = -1;
	UStaticMesh* Shell = Part(Kind, 0); const bool bPack = Shell != nullptr;
	if (!bPack && Kind.StartsWith(TEXT("veh"))) Kind = TEXT("SM_CarHatch"); // from a game saved with the pack
	if (!bPack) Shell = LoadObject<UStaticMesh>(nullptr, *(TEXT("/Game/City/Meshes/") + Kind));
	Body->SetStaticMesh(Shell);
	const int32 Slot = Body->GetMaterialIndex(bPack ? TEXT("veh_carPaint") : TEXT("CarPaint"));
	if (!bPack || !OwnPaint(Kind)) if (UMaterialInstanceDynamic* M = Slot >= 0 ? Body->CreateDynamicMaterialInstance(Slot) : nullptr) { if (bPack) Spray(M, Paint); else M->SetVectorParameterValue(TEXT("Paint"), Paint); }
	const auto Lamp = [this](const TCHAR* Name) { const int32 I = Body->GetMaterialIndex(Name); return I >= 0 ? Body->CreateDynamicMaterialInstance(I) : nullptr; };
	TailGlass = bPack ? nullptr : Lamp(TEXT("TailLight")); HeadGlass = bPack ? nullptr : Lamp(TEXT("HeadLight")); PackLight = bPack ? Lamp(TEXT("veh_light")) : nullptr;
	if (PackLight)
	{	// the pack is lit for a much brighter camera than ours
		PackLight->SetScalarParameterValue(TEXT("Headlight Brightness LE"), 45); PackLight->SetScalarParameterValue(TEXT("Run Brightness LE"), 14); PackLight->SetScalarParameterValue(TEXT("Brake Brightness LE"), 60);
		PackLight->SetScalarParameterValue(TEXT("PoliceLight Brightness"), 400); PackLight->SetScalarParameterValue(TEXT("PoliceLight Amt"), Driver == ECtDriver::Police ? 1 : 0);
	}
	Glass->SetStaticMesh(bPack ? Part(Kind, 1) : nullptr);
	if (bPack)
	{	// the pack's lamps are run by its own traffic system, which is not here: our lamp material goes behind its red glass, and two bulbs behind the clear glass
		if (UMaterialInterface* Red = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/City/Materials/M_TailLight")))
		{
			TailGlass = UMaterialInstanceDynamic::Create(Red, this); const int32 I = Glass->GetMaterialIndex(TEXT("veh_glass_red_inner")); if (I >= 0) Glass->SetMaterial(I, TailGlass);
		}
		if (UMaterialInterface* White = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/City/Materials/M_HeadLight"))) HeadGlass = UMaterialInstanceDynamic::Create(White, this);
		UStaticMesh* Ball = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Sphere"));
		const FBox S = Shell->GetBoundingBox(); const FVector At = FrontLamp(Kind, Glass->GetStaticMesh(), S.Max.X, S.GetSize().Y * 0.43f);
		for (int32 I = 0; I < 2; I++) { Bulbs[I]->SetStaticMesh(Ball); Bulbs[I]->SetMaterial(0, HeadGlass); Bulbs[I]->SetRelativeLocation(FVector(At.X, I ? At.Y : -At.Y, At.Z)); }
	}
	UStaticMesh* Hatch = bPack ? nullptr : LoadObject<UStaticMesh>(nullptr, TEXT("/Game/City/Meshes/SM_WheelHatch"));
	for (int32 I = 0; I < 4; I++)
	{
		// ours: the same numbers as Content/Data/cars.json, which places the parked ones. The pack's wheels are modelled in place, so they say themselves where they go.
		Hub[I] = FVector(I < 2 ? 125.4f : -125.4f, I % 2 ? 72 : -72, 31.3f); Pivot[I] = FVector::ZeroVector; Radius[I] = 31.3f;
		UStaticMesh* W = bPack ? Part(Kind, I + 2) : Hatch;
		if (bPack && W) { const FBox S = W->GetBoundingBox(); Pivot[I] = S.GetCenter(); Radius[I] = S.GetSize().Z / 2; Hub[I] = FVector(Pivot[I].X, Pivot[I].Y, Radius[I]); }
		Wheels[I]->SetStaticMesh(W);
	}
	if (Shell)
	{
		const FBox S = Shell->GetBoundingBox(); Nose = S.Max.X; Rear = S.Min.X; Half = S.GetSize().Y * 0.43f;
		for (int32 I = 0; I < 2; I++) Beams[I]->SetRelativeLocation(FVector(Nose + 12, (I ? 0.68f : -0.68f) * Half, 72));
		Tail->SetRelativeLocation(FVector(Rear - 130, 0, 45)); Beacon->SetRelativeLocation(FVector(-10, 0, S.Max.Z + 14));
		Arm->SetRelativeLocation(FVector(0, 0, FMath::Max(130.f, (float)S.Max.Z * 0.85f))); ArmLength = 620 + FMath::Max(0.f, Nose - Rear - 420) * 0.6f; Arm->TargetArmLength = ArmLength;
	}
	Body->SetSimulatePhysics(true);
	Body->SetMassOverrideInKg(NAME_None, 1500, true);
	// the weight sits low, midway between the axles, whatever shape the body is
	Body->SetCenterOfMass(FVector::ZeroVector);
	const FVector Middle = Body->GetComponentTransform().InverseTransformPosition(Body->GetCenterOfMass());
	Body->SetCenterOfMass(FVector((Hub[0].X + Hub[2].X) / 2, 0, bPack ? 44 : Middle.Z - 35) - FVector(Middle.X, Middle.Y, Middle.Z));
}
void ACtCar::SetRoute(int32 I, int32 J, int32 D, int32 InLane) { CrossI = I; CrossJ = J; Heading = D; Lane = InLane; Stage = 0; bPicked = false; WaitFor = 0; }
float ACtCar::Speed() const { return FVector::DotProduct(Body->GetPhysicsLinearVelocity(), GetActorForwardVector()); }
void ACtCar::SetNight(bool bNight) { bDark = bNight; for (USpotLightComponent* L : Beams) L->SetVisibility(bNight && Driver != ECtDriver::Empty); }

void ACtCar::Hurt(float Damage)
{
	Health = FMath::Max(0.f, Health - Damage);
}

void ACtCar::Tick(float Dt)
{
	Super::Tick(Dt);
	if (!City || Dt <= 0) return;
	if (Driver == ECtDriver::Traffic || Driver == ECtDriver::Police) Drive(Dt);
	if (Driver == ECtDriver::Empty) { Throttle = 0; Steer = 0; bHandbrake = true; }
	Physics(FMath::Min(Dt, 0.05f));
	Noise(Dt); Lights(Dt);
	HurtTimer -= Dt;
	if (FMath::Abs(Speed()) > 350 && HurtTimer <= 0) HitPeople();
}

void ACtCar::Lights(float Dt)
{	// lamps on after dark, brighter while slowing down
	const bool bOn = Driver != ECtDriver::Empty; const float V = Speed(); const bool bSlowing = bOn && (Throttle * V < -20 || (bHandbrake && FMath::Abs(V) > 30) || (Driver != ECtDriver::Player && bHandbrake));
	const bool bCop = Driver == ECtDriver::Police; Beacon->SetVisibility(bCop); if (bCop) Beacon->SetLightColor(FMath::Fmod(Age, 0.5f) < 0.25f ? FLinearColor(1, 0.02f, 0.02f) : FLinearColor(0.03f, 0.1f, 1));
	const float Want = !bOn ? 0 : bSlowing ? 1.f : bDark ? 0.25f : 0.f, Now = TailNow < 0 ? Want : FMath::FInterpTo(TailNow, Want, Dt, 14);
	if (FMath::Abs(Now - TailNow) < 0.002f) return;
	TailNow = Now; Tail->SetVisibility(bDark && Now > 0.01f); Tail->SetIntensity(Now * 4);
	if (TailGlass) TailGlass->SetScalarParameterValue(TEXT("On"), Now * 10);
	if (HeadGlass) HeadGlass->SetScalarParameterValue(TEXT("On"), bOn && bDark ? 6.f : 0.f);
	for (UStaticMeshComponent* B : Bulbs) B->SetVisibility(PackLight && bOn && bDark);
	if (PackLight)
	{
		PackLight->SetScalarParameterValue(TEXT("Headlight Amt LE"), bOn && bDark ? 1.f : 0.f); PackLight->SetScalarParameterValue(TEXT("Run Amt LE"), bOn && bDark ? 1.f : 0.f);
		PackLight->SetScalarParameterValue(TEXT("Brake Amt LE"), bSlowing ? Now : 0.f);
	}
}

UAudioComponent* ACtCar::Loop(const TCHAR* Name)
{
	ACtGameMode* M = GetWorld()->GetAuthGameMode<ACtGameMode>(); USoundBase* S = M ? M->Sound(Name) : nullptr;
	return S ? UGameplayStatics::SpawnSoundAttached(S, Body, NAME_None, FVector::ZeroVector, FRotator::ZeroRotator, EAttachLocation::KeepRelativeOffset, true, 0.01f, 1, 0, M->Near(), nullptr, false) : nullptr;
}
void ACtCar::Noise(float Dt)
{
	const ACtGameMode* M = GetWorld()->GetAuthGameMode<ACtGameMode>(); if (!M) return;
	const float On = M->Loud(), V = FMath::Abs(Speed()); const bool bMine = Driver == ECtDriver::Player;
	if (Driver != ECtDriver::Empty && !Motor) Motor = Loop(TEXT("engine"));
	if (Motor)
	{
		const float Gear = FMath::Fmod(V, 1100.f) / 1100, Rev = 0.7f + FMath::Min(V / 4000, 0.5f) + Gear * 0.55f * FMath::Min(1.f, V / 400) + FMath::Abs(Throttle) * 0.15f;
		Motor->SetPitchMultiplier(Rev); Motor->SetVolumeMultiplier(FMath::Max(0.001f, On * (Driver == ECtDriver::Empty ? 0 : bMine ? 0.5f + 0.25f * FMath::Abs(Throttle) : 0.3f)));
	}
	if (bMine && !Skid) Skid = Loop(TEXT("skid"));
	if (Skid) Skid->SetVolumeMultiplier(FMath::Max(0.001f, On * FMath::GetMappedRangeValueClamped(FVector2D(260, 900), FVector2D(0, 0.7f), SlipNow)));
	if (Driver == ECtDriver::Police && !Siren) Siren = Loop(TEXT("siren"));
	if (Siren) Siren->SetVolumeMultiplier(FMath::Max(0.001f, On * (Driver == ECtDriver::Police ? 0.55f : 0)));
	const FVector Now = Body->GetPhysicsLinearVelocity(); const float Hit = (float)(Now - LastV).Size(); LastV = Now;
	Age += Dt;
	if (Hit > 420 && Dt < 0.1f && Age > 0.5f) { const FVector At = GetActorLocation(); const_cast<ACtGameMode*>(M)->Play(TEXT("crash"), &At, FMath::Min(1.f, Hit / 1500)); if (bMine) Hurt(Hit * 0.012f); }
}

void ACtCar::Physics(float Dt)
{
	const FTransform T = Body->GetComponentTransform();
	const FVector Up = T.GetUnitAxis(EAxis::Z);
	const float V = Speed(), Kmh = FMath::Abs(V) * 0.036f;
	const float Lock = FMath::GetMappedRangeValueClamped(FVector2D(20, 140), FVector2D(34, 6), Kmh);
	SteerNow = FMath::FInterpTo(SteerNow, Steer * Lock, Dt, 7);
	Spin = FMath::Fmod(Spin + V * Dt / Radius[0] * 180 / PI, 360.f);
	FCollisionQueryParams Q(SCENE_QUERY_STAT(CtWheel), false, this);
	const float Quarter = 1500 / 4.f; SlipNow = 0;
	for (int32 I = 0; I < 4; I++)
	{
		const bool bFront = I < 2; const float Side = I % 2 ? 1 : -1;
		const FVector Local = Hub[I]; const float WheelRadius = Radius[I];
		const FVector Top = T.TransformPosition(Local + FVector(0, 0, 35)), End = Top - Up * (Reach + WheelRadius);
		FHitResult H; float Drop = Reach;
		const bool bGround = GetWorld()->LineTraceSingleByChannel(H, Top, End, ECC_WorldStatic, Q);
		if (bGround)
		{
			Drop = FMath::Max(0.f, H.Distance - WheelRadius);
			const FVector Vel = Body->GetPhysicsLinearVelocityAtPoint(H.Location);
			// spring and damper, in kg cm/s2
			const float Load = FMath::Clamp((Reach - Drop) * 42000.f - FVector::DotProduct(Vel, Up) * 3600.f, 0.f, 1800000.f);
			Body->AddForceAtLocation(H.ImpactNormal * Load, Top);
			const FRotator Yaw(0, bFront ? SteerNow : 0, 0);
			FVector Fwd = FVector::VectorPlaneProject(T.TransformVectorNoScale(Yaw.Vector()), H.ImpactNormal).GetSafeNormal();
			const FVector Right = FVector::CrossProduct(H.ImpactNormal, Fwd);
			const float Slip = FVector::DotProduct(Vel, Right), Along = FVector::DotProduct(Vel, Fwd);
			const bool bLocked = bHandbrake && !bFront; SlipNow = FMath::Max(SlipNow, FMath::Abs(Slip) + (bLocked ? FMath::Abs(Along) * 0.5f : 0));
			const float Grip = Load * (bLocked ? 0.55f : 1.25f);
			float Side2 = FMath::Clamp(-Slip * Quarter / Dt * 0.35f, -Grip, Grip), Drive2 = -Along * 6.f; // rolling drag
			const bool bBraking = Throttle * V < 0 && FMath::Abs(V) > 60;
			if (bLocked) Drive2 += FMath::Clamp(-Along * Quarter / Dt * 0.3f, -Grip, Grip);
			else if (bBraking) Drive2 += -FMath::Sign(V) * Quarter * 1050 * FMath::Abs(Throttle);
			else
			{
				const float Top2 = Throttle < 0 ? 1200 : 5000; // cm/s
				Drive2 += Throttle * Quarter * 780 * FMath::Max(0.f, 1 - FMath::Square(V / Top2)) * (Health > 0 ? 1 : 0.15f);
				if (Throttle == 0 && FMath::Abs(V) < 60) Drive2 += FMath::Clamp(-Along * Quarter / Dt * 0.2f, -Grip, Grip);
			}
			const FVector2D Force = FVector2D(Drive2, Side2).GetSafeNormal() * FMath::Min(Grip, FVector2D(Drive2, Side2).Size());
			Body->AddForceAtLocation(Fwd * Force.X + Right * Force.Y, H.Location + Up * 22);
		}
		// our one wheel model has its outside on the left, so the right pair turns round. The pack has a model for each side.
		const bool bFlip = Side > 0 && Pivot[I].IsNearlyZero();
		const FQuat Roll(FVector::RightVector, FMath::DegreesToRadians(Spin));
		const FQuat Turn(FVector::UpVector, FMath::DegreesToRadians((bFront ? SteerNow : 0) + (bFlip ? 180 : 0))), Now = Turn * (bFlip ? Roll.Inverse() : Roll);
		Wheels[I]->SetRelativeLocationAndRotation(Local + FVector(0, 0, 35 - Drop) - Now.RotateVector(Pivot[I]), Now);
	}
	Body->AddForce(-Body->GetPhysicsLinearVelocity() * Body->GetPhysicsLinearVelocity().Size() * 0.006f); // air
}

void ACtCar::SteerTo(const FVector2D& P, float Want)
{
	const FVector L = GetActorTransform().InverseTransformPosition(FVector(P, GetActorLocation().Z));
	const float Angle = FMath::RadiansToDegrees(FMath::Atan2(L.Y, L.X));
	Steer = FMath::Clamp(Angle / 24, -1.f, 1.f);
	const float V = Speed();
	Throttle = V < Want - 40 ? FMath::Clamp((Want - V) / 350, 0.15f, 0.75f) : V > Want + 60 ? -FMath::Clamp((V - Want) / 400, 0.1f, 1.f) : 0;
	bHandbrake = Want <= 0 && V < 40;
}

/** Whether there is room to cross the next junction: nobody waiting where it comes out, nobody still crossing, nobody coming the other way on a left turn. */
bool ACtCar::WayClear(int32 NI, int32 NJ) const
{
	const ACtGameMode* M = GetWorld()->GetAuthGameMode<ACtGameMode>(); if (!M) return true;
	const Ct::Vec Out = City->Grid.ExitPoint(NI, NJ, NextHeading, Lane), Go = Ct::Grid::Dir(Heading), To = Ct::Grid::Dir(NextHeading), Line = City->Grid.StopPoint(NI, NJ, Heading, Lane);
	const bool bLeft = ((NextHeading - Heading) & 3) == 3;
	for (const ACtCar* O : M->AllCars())
	{
		if (!IsValid(O) || O == this) continue;
		const FVector P = O->GetActorLocation(), F = O->GetActorForwardVector(); const float V = FMath::Abs(O->Speed()); const Ct::Vec At{P.X, P.Y};
		const Ct::Vec E = At - Out; const double Past = Ct::Dot(E, To), Beside = FMath::Abs(E.X * To.Y - E.Y * To.X);
		if (V < 250 && Past > -250 && Past < 800 && Beside < 190) return false;
		const Ct::Vec L = At - Line; const double Up = Ct::Dot(L, Go), Side = FMath::Abs(L.X * Go.Y - L.Y * Go.X), Same = F.X * Go.X + F.Y * Go.Y;
		if (O->Stage == 1 && FMath::Abs(Same) < 0.8 && V > 60 && Up > 0 && Up < 2400 && Side < 1500) return false;
		if (bLeft && Same < -0.8 && V > 200 && Up > 300 && Up < 4500 && Side < 1700) return false;
	}
	return true;
}
void ACtCar::Drive(float Dt)
{
	const Ct::Grid& G = City->Grid;
	const FVector Me = GetActorLocation(); const Ct::Vec At{Me.X, Me.Y};
	APawn* Target = UGameplayStatics::GetPlayerPawn(this, 0);
	const bool bCop = Driver == ECtDriver::Police;
	const float Gap = Target ? FVector::Dist2D(Target->GetActorLocation(), Me) : 1e9f;
	float Cruise = bCop ? 2300 : 1050;
	if (bCop && Gap < 2600) // close enough to go straight for them
	{
		const bool bOnFoot = Cast<ACtCar>(Target) == nullptr;
		SteerTo(FVector2D(Target->GetActorLocation()), bOnFoot ? (Gap < 1300 ? 0 : 900) : 2600);
		StuckFor = FMath::Abs(Speed()) < 60 && !(bOnFoot && Gap < 1300) ? StuckFor + Dt : 0;
		if (StuckFor > 1.5f) { Throttle = -0.8f; bHandbrake = false; Steer = -Steer; if (StuckFor > 3) StuckFor = 0; }
		return;
	}
	// Stage 0: drive to the stop line of the next junction. Stage 1: cross it.
	const int32 NI = CrossI + G.StepX(Heading), NJ = CrossJ + G.StepY(Heading);
	Ct::Vec Goal;
	if (Stage == 0)
	{
		Goal = G.StopPoint(NI, NJ, Heading, Lane);
		const double Left = Ct::Dot(Goal - At, Ct::Grid::Dir(Heading));
		const int Light = Ct::Signal(City->Clock, Heading);
		if (!bCop && Light > 0 && Left > -150 && Left < 2600) Cruise = Left < 180 ? 0 : FMath::Min(Cruise, (float)FMath::Sqrt(2 * 380 * FMath::Max(0.0, Left - 120)));
		bool bGo = true;
		if (!bCop && Left < 1200)
		{
			if (!bPicked) { NextHeading = G.Turn(NI, NJ, Heading, Lane, FMath::FRand(), nullptr); bPicked = true; }
			if (Light == 0 && Left > -100 && WaitFor < 9 && !WayClear(NI, NJ)) { bGo = false; Cruise = Left < 90 ? 0 : FMath::Min(Cruise, (float)FMath::Sqrt(2 * 380 * FMath::Max(0.0, Left - 60))); if (FMath::Abs(Speed()) < 80) WaitFor += Dt; }
		}
		if (Left < 60 && ((Light == 0 && bGo) || bCop || Left < -150))
		{
			const Ct::Vec P = Target ? Ct::Vec{Target->GetActorLocation().X, Target->GetActorLocation().Y} : Ct::Vec{};
			if (!bPicked) NextHeading = G.Turn(NI, NJ, Heading, Lane, FMath::FRand(), bCop && Target ? &P : nullptr);
			Stage = 1; bPicked = false; WaitFor = 0;
		}
		// aim at a point up the lane instead of the far stop line, so the car holds its lane
		const Ct::Vec D = Ct::Grid::Dir(Heading); Goal = Goal - D * FMath::Max(0.0, Left - FMath::Max(700.0, Speed() * 0.9));
	}
	if (Stage == 1)
	{
		Goal = G.ExitPoint(NI, NJ, NextHeading, Lane);
		if (NextHeading != Heading) Cruise = FMath::Min(Cruise, bCop ? 900.f : 560.f);
		const Ct::Vec Off = Goal - At;
		if (Ct::Dot(Off, Ct::Grid::Dir(NextHeading)) < 260 && Ct::Len(Off) < 700) { CrossI = NI; CrossJ = NJ; Heading = NextHeading; Stage = 0; }
	}
	// slow down for whatever is ahead
	FCollisionQueryParams Q(SCENE_QUERY_STAT(CtDrive), false, this);
	const float Look = 380 + FMath::Max(0.f, Speed()) * 1.1f; FHitResult H;
	const FVector Ahead = Me + GetActorForwardVector() * (Nose + 45) + FVector(0, 0, 75), Way = Stage == 1 ? (GetActorForwardVector() + FVector(Goal.X - Me.X, Goal.Y - Me.Y, 0).GetSafeNormal() * 0.9).GetSafeNormal() : GetActorForwardVector();   // round the bend, not straight on
	FCollisionObjectQueryParams Things(ECC_Pawn); Things.AddObjectTypesToQuery(ECC_PhysicsBody); Things.AddObjectTypesToQuery(ECC_Vehicle); Things.AddObjectTypesToQuery(ECC_WorldDynamic);
	if (GetWorld()->SweepSingleByObjectType(H, Ahead, Ahead + Way * Look, FQuat::Identity, Things, FCollisionShape::MakeSphere(85), Q))
		if (!bCop || H.Distance < 500) Cruise = FMath::Min(Cruise, FMath::Max(0.f, (H.Distance - 220) * 1.1f));
	SteerTo(FVector2D(Goal.X, Goal.Y), Cruise);
	StuckFor = FMath::Abs(Speed()) < 40 ? StuckFor + Dt : 0; // the game mode replaces cars that stay stuck out of sight
}

void ACtCar::HitPeople()
{
	TArray<FOverlapResult> Hits; FCollisionQueryParams Q(SCENE_QUERY_STAT(CtBump), false, this);
	if (!GetWorld()->OverlapMultiByObjectType(Hits, GetActorLocation() + GetActorForwardVector() * 60 * FMath::Sign(Speed()) + FVector(0, 0, 80), GetActorQuat(), FCollisionObjectQueryParams(ECC_Pawn), FCollisionShape::MakeBox(FVector((Nose - Rear) / 2 + 40, Half + 12, 60)), Q)) return;
	for (const FOverlapResult& R : Hits)
	{
		ACtNpc* N = Cast<ACtNpc>(R.GetActor());
		if (!N || N->IsDead()) continue;
		N->Hurt(FMath::Abs(Speed()) * 0.09f, Body->GetPhysicsLinearVelocity() * 0.8f + FVector(0, 0, 250));
		HurtTimer = 0.2f;
		if (Driver == ECtDriver::Player) if (ACtGameMode* M = GetWorld()->GetAuthGameMode<ACtGameMode>()) M->Crime(N->bCop ? 1.2f : 0.6f);
	}
}
void ACtCar::SetZoom(float Z) { Arm->TargetArmLength = ArmLength * FMath::Max(0.62f, Z); }
