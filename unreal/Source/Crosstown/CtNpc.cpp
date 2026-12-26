#include "CtNpc.h"
#include "CtCar.h"
#include "CtCity.h"
#include "CtGameMode.h"
#include "CtPeople.h"
#include "AIController.h"
#include "Components/CapsuleComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Kismet/GameplayStatics.h"

ACtNpc::ACtNpc()
{
	PrimaryActorTick.bCanEverTick = true;
	AIControllerClass = AAIController::StaticClass();
	AutoPossessAI = EAutoPossessAI::PlacedInWorldOrSpawned;
	bUseControllerRotationYaw = false;
	GetCapsuleComponent()->InitCapsuleSize(34, 90);
	GetMesh()->SetRelativeLocationAndRotation(FCtPeople::Feet, FRotator(0, -90, 0));
	GetCapsuleComponent()->SetCollisionResponseToChannel(ECC_Visibility, ECR_Block);
	GetCapsuleComponent()->SetCollisionResponseToChannel(ECC_Camera, ECR_Ignore);
	GetMesh()->SetCollisionResponseToChannel(ECC_Camera, ECR_Ignore); // walking past somebody must not push the camera in
	UCharacterMovementComponent* M = GetCharacterMovement();
	M->bOrientRotationToMovement = true; M->RotationRate = FRotator(0, 360, 0); M->MaxWalkSpeed = 140; M->bUseRVOAvoidance = true; M->AvoidanceConsiderationRadius = 160;
}
void ACtNpc::Setup(ACtCity* InCity, bool bInCop, bool bInStill)
{
	City = InCity; bCop = bInCop; bStill = bInStill; Pace = FMath::FRandRange(0.85f, 1.2f);
	Life = bCop ? 90 : 60;
	FCtPeople::Dress(this, bCop ? FString(TEXT("Officer")) : FString());
}
void ACtNpc::SetWalk(int32 I, int32 J, int32 InCorner) { BlockI = I; BlockJ = J; Corner = InCorner; Way = FMath::RandBool() ? 1 : 3; }
FVector ACtNpc::CornerOf(const ACtCity* City, int32 I, int32 J, int32 Corner)
{
	const Ct::Vec C = City->Grid.Block(I, J);
	const double X = City->Grid.BlockX / 2 - 240, Y = City->Grid.BlockY / 2 - 240; // the clear strip between shop fronts and trees
	return FVector(C.X + (Corner == 0 || Corner == 3 ? X : -X), C.Y + (Corner < 2 ? Y : -Y), 110);
}
void ACtNpc::Scare(const FVector& From) { if (!bCop && !bStill) { Fear = FMath::FRandRange(6.f, 11.f); FearFrom = From; } }

void ACtNpc::Hurt(float Damage, const FVector& Push)
{
	if (IsDead()) return;
	Life -= Damage;
	if (!IsDead()) { Scare(GetActorLocation() - Push); return; }
	if (ACtGameMode* Mode = GetWorld()->GetAuthGameMode<ACtGameMode>()) Mode->Rules.Judge(bCop ? -6 : -5);
	GetCharacterMovement()->DisableMovement();
	GetCapsuleComponent()->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	GetMesh()->SetCollisionProfileName(TEXT("Ragdoll")); GetMesh()->SetCollisionResponseToChannel(ECC_Camera, ECR_Ignore);
	GetMesh()->SetSimulatePhysics(true);
	GetMesh()->AddImpulse(Push, NAME_None, true);
}

void ACtNpc::Tick(float Dt)
{
	Super::Tick(Dt); Hair.Tick(this, Dt);
	if (!City) return;
	if (IsDead()) { DeadFor += Dt; return; }
	if (bCop) { CopThink(Dt); return; }
	const FVector Me = GetActorLocation();
	if (bComing) if (const APawn* P = UGameplayStatics::GetPlayerPawn(this, 0))
	{	// jogs over, stepping round whatever stops it
		const FVector To = P->GetActorLocation() - Me; const double D = To.Size2D(); GetCharacterMovement()->MaxWalkSpeed = D > 700 ? 480 : 190;
		if (D > 210)
		{
			ShotTimer += Dt; if (ShotTimer > 1.5f) { ShotTimer = 0; Fear = 0; bAround = FVector::Dist2D(Me, FearFrom) < 120; FearFrom = Me; }
			FVector Go = To.GetSafeNormal2D(); if (bAround) Go = (Go + FVector(-Go.Y, Go.X, 0) * 1.6).GetSafeNormal2D();
			AddMovementInput(Go); return;
		}
	}
	if (bStill || (Waiting -= Dt) > 0)
	{
		const APawn* P = UGameplayStatics::GetPlayerPawn(this, 0); // people you deal with look at you
		if (P && FVector::Dist2D(P->GetActorLocation(), Me) < 700) SetActorRotation(FMath::RInterpTo(GetActorRotation(), FRotator(0, (P->GetActorLocation() - Me).Rotation().Yaw, 0), Dt, 5));
		return;
	}
	if (Fear > 0)
	{
		Fear -= Dt; GetCharacterMovement()->MaxWalkSpeed = 520;
		// away from the danger, along the pavement
		const FVector A = CornerOf(City, BlockI, BlockJ, Corner), B = CornerOf(City, BlockI, BlockJ, (Corner + 2) % 4);
		if (Fear > 0 && FVector::DotProduct(A - Me, Me - FearFrom) < 0 && FVector::DotProduct(B - Me, Me - FearFrom) > 0) { Way = 4 - Way; Corner = (Corner + Way) % 4; FearFrom = Me - (CornerOf(City, BlockI, BlockJ, Corner) - Me); }
	}
	else GetCharacterMovement()->MaxWalkSpeed = 140 * Pace;
	const FVector To = CornerOf(City, BlockI, BlockJ, Corner) - Me;
	if (To.Size2D() < 120) Corner = (Corner + Way) % 4;
	AddMovementInput(To.GetSafeNormal2D());
}

void ACtNpc::CopThink(float Dt)
{
	ACtGameMode* Mode = GetWorld()->GetAuthGameMode<ACtGameMode>();
	APawn* P = UGameplayStatics::GetPlayerPawn(this, 0);
	if (!Mode || !P || Mode->Stars() == 0) { GetCharacterMovement()->MaxWalkSpeed = 140; return; }
	const FVector To = P->GetActorLocation() - GetActorLocation(); const float D = To.Size();
	GetCharacterMovement()->MaxWalkSpeed = 560;
	const bool bShoots = Mode->Stars() >= 2;
	if (D > (bShoots ? 1100 : 130)) AddMovementInput(To.GetSafeNormal2D());
	else SetActorRotation(FRotator(0, To.Rotation().Yaw, 0));
	FHitResult H; FCollisionQueryParams Q(SCENE_QUERY_STAT(CtSee), false, this); Q.AddIgnoredActor(P);
	const bool bSees = D < 6000 && !GetWorld()->LineTraceSingleByChannel(H, GetPawnViewLocation(), P->GetActorLocation() + FVector(0, 0, 40), ECC_WorldStatic, Q);
	if (bSees) Mode->Seen();
	if (D < 190 && !Cast<ACtCar>(P)) Mode->Arresting(Dt);
	ShotTimer -= Dt;
	if (!bShoots || !bSees || D > 2800 || ShotTimer > 0) return;
	ShotTimer = FMath::FRandRange(0.7f, 1.5f);
	const FVector Here = GetActorLocation(); Mode->Play(TEXT("shot"), &Here, 0.8f, 0.9f);
	FCtPeople::Flash(this, GetActorLocation() + GetActorForwardVector() * 60 + FVector(0, 0, 45));
	const float Odds = FMath::GetMappedRangeValueClamped(FVector2D(300, 2800), FVector2D(0.6f, 0.15f), D) * (P->GetVelocity().Size() > 450 ? 0.6f : 1);
	if (FMath::FRand() < Odds) Mode->HurtPlayer(FMath::RandRange(6, 11));
}
