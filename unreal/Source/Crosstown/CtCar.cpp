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
#include "Materials/MaterialInstanceDynamic.h"

static const float Reach = 45.f; // Reach: how far a wheel can hang below its top position, plus rest travel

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
		L->SetIntensityUnits(ELightUnits::Candelas); L->SetIntensity(130); L->SetAttenuationRadius(4500); L->SetOuterConeAngle(28); L->SetInnerConeAngle(8); L->SetLightColor(FLinearColor(1, 0.93f, 0.8f)); L->SetCastShadows(false); L->SetVisibility(false);
		Beams.Add(L);
	}
	Tail = CreateDefaultSubobject<UPointLightComponent>("Tail");
	Tail->SetupAttachment(Body); Tail->SetRelativeLocation(FVector(-250, 0, 62)); Tail->SetIntensityUnits(ELightUnits::Candelas); Tail->SetIntensity(0); Tail->SetAttenuationRadius(900); Tail->SetLightColor(FLinearColor(1, 0.03f, 0.015f)); Tail->SetCastShadows(false); Tail->SetVisibility(false);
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
	Body->SetStaticMesh(LoadObject<UStaticMesh>(nullptr, *(TEXT("/Game/City/Meshes/") + Mesh)));
	// where the wheels go: the same numbers as Content/Data/cars.json, which places the parked ones
	Kind = Mesh; Colour = Paint; const TCHAR* Wheel = TEXT("SM_WheelHatch"); const TCHAR* Coat = TEXT("CarPaint");
	Track = 72; Base = 125.4f; WheelRadius = 31.3f; // every car is the hatchback for now, the police one too
	const int32 Slot = Body->GetMaterialIndex(Coat);
	if (UMaterialInstanceDynamic* M = Slot >= 0 ? Body->CreateDynamicMaterialInstance(Slot) : nullptr) M->SetVectorParameterValue(TEXT("Paint"), Paint);
	const int32 Back = Body->GetMaterialIndex(TEXT("TailLight")), Front = Body->GetMaterialIndex(TEXT("HeadLight"));
	TailGlass = Back >= 0 ? Body->CreateDynamicMaterialInstance(Back) : nullptr; HeadGlass = Front >= 0 ? Body->CreateDynamicMaterialInstance(Front) : nullptr; TailNow = -1;
	UStaticMesh* W = LoadObject<UStaticMesh>(nullptr, *(FString(TEXT("/Game/City/Meshes/")) + Wheel));
	for (UStaticMeshComponent* C : Wheels) C->SetStaticMesh(W);
	Body->SetSimulatePhysics(true);
	Body->SetMassOverrideInKg(NAME_None, 1500, true);
	Body->SetCenterOfMass(FVector(0, 0, -35));
}
void ACtCar::SetRoute(int32 I, int32 J, int32 D, int32 InLane) { CrossI = I; CrossJ = J; Heading = D; Lane = InLane; Stage = 0; }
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
	const float Want = !bOn ? 0 : bSlowing ? 1.f : bDark ? 0.25f : 0.f, Now = TailNow < 0 ? Want : FMath::FInterpTo(TailNow, Want, Dt, 14);
	if (FMath::Abs(Now - TailNow) < 0.002f) return;
	TailNow = Now; Tail->SetVisibility(bDark && Now > 0.01f); Tail->SetIntensity(Now * 16);
	if (TailGlass) TailGlass->SetScalarParameterValue(TEXT("On"), Now * 26);
	if (HeadGlass) HeadGlass->SetScalarParameterValue(TEXT("On"), bOn && bDark ? 14.f : 0.f);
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
	Spin = FMath::Fmod(Spin + V * Dt / WheelRadius * 180 / PI, 360.f);
	FCollisionQueryParams Q(SCENE_QUERY_STAT(CtWheel), false, this);
	const float Quarter = 1500 / 4.f; SlipNow = 0;
	for (int32 I = 0; I < 4; I++)
	{
		const bool bFront = I < 2; const float Side = I % 2 ? 1 : -1;
		const FVector Local(bFront ? Base : -Base, Side * Track, WheelRadius);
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
		Wheels[I]->SetRelativeLocation(Local + FVector(0, 0, 35 - Drop));
		// the wheel model has its outside on the left, so the right pair turns round
		const FQuat Roll(FVector::RightVector, FMath::DegreesToRadians(Spin));
		const FQuat Turn(FVector::UpVector, FMath::DegreesToRadians((bFront ? SteerNow : 0) + (Side > 0 ? 180 : 0)));
		Wheels[I]->SetRelativeRotation(Turn * (Side > 0 ? Roll.Inverse() : Roll));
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
		if (Left < 60 && (Light == 0 || bCop || Left < -150))
		{
			const Ct::Vec P = Target ? Ct::Vec{Target->GetActorLocation().X, Target->GetActorLocation().Y} : Ct::Vec{};
			NextHeading = G.Turn(NI, NJ, Heading, Lane, FMath::FRand(), bCop && Target ? &P : nullptr); Stage = 1;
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
	const FVector Nose = Me + GetActorForwardVector() * 250 + FVector(0, 0, 75);
	FCollisionObjectQueryParams Things(ECC_Pawn); Things.AddObjectTypesToQuery(ECC_PhysicsBody); Things.AddObjectTypesToQuery(ECC_Vehicle); Things.AddObjectTypesToQuery(ECC_WorldDynamic);
	if (GetWorld()->SweepSingleByObjectType(H, Nose, Nose + GetActorForwardVector() * Look, FQuat::Identity, Things, FCollisionShape::MakeSphere(70), Q))
		if (!bCop || H.Distance < 500) Cruise = FMath::Min(Cruise, FMath::Max(0.f, (H.Distance - 220) * 1.1f));
	SteerTo(FVector2D(Goal.X, Goal.Y), Cruise);
	StuckFor = FMath::Abs(Speed()) < 40 ? StuckFor + Dt : 0; // the game mode replaces cars that stay stuck out of sight
}

void ACtCar::HitPeople()
{
	TArray<FOverlapResult> Hits; FCollisionQueryParams Q(SCENE_QUERY_STAT(CtBump), false, this);
	if (!GetWorld()->OverlapMultiByObjectType(Hits, GetActorLocation() + GetActorForwardVector() * 60 * FMath::Sign(Speed()) + FVector(0, 0, 80), GetActorQuat(), FCollisionObjectQueryParams(ECC_Pawn), FCollisionShape::MakeBox(FVector(245, 100, 60)), Q)) return;
	for (const FOverlapResult& R : Hits)
	{
		ACtNpc* N = Cast<ACtNpc>(R.GetActor());
		if (!N || N->IsDead()) continue;
		N->Hurt(FMath::Abs(Speed()) * 0.09f, Body->GetPhysicsLinearVelocity() * 0.8f + FVector(0, 0, 250));
		HurtTimer = 0.2f;
		if (Driver == ECtDriver::Player) if (ACtGameMode* M = GetWorld()->GetAuthGameMode<ACtGameMode>()) M->Crime(N->bCop ? 1.2f : 0.6f);
	}
}
void ACtCar::SetZoom(float Z) { Arm->TargetArmLength = 620 * FMath::Max(0.62f, Z); }
