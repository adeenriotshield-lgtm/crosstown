#include "CtCharacter.h"
#include "CtController.h"
#include "CtCar.h"
#include "CtGameMode.h"
#include "CtNpc.h"
#include "CtPeople.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/Controller.h"
#include "GameFramework/SpringArmComponent.h"

ACtCharacter::ACtCharacter()
{
	PrimaryActorTick.bCanEverTick = true;
	GetCapsuleComponent()->InitCapsuleSize(34, 90);
	GetMesh()->SetRelativeLocationAndRotation(FCtPeople::Feet, FRotator(0, -90, 0)); // set here, because standing up from a crouch puts back the height the class started with
	bUseControllerRotationYaw = false;
	UCharacterMovementComponent* M = GetCharacterMovement();
	M->bOrientRotationToMovement = true; M->RotationRate = FRotator(0, 540, 0); M->JumpZVelocity = 470; M->AirControl = 0.25f; M->MaxAcceleration = 1500; M->BrakingDecelerationWalking = 1400; M->GetNavAgentPropertiesRef().bCanCrouch = true;
	Arm = CreateDefaultSubobject<USpringArmComponent>("Arm");
	Arm->SetupAttachment(RootComponent); Arm->TargetArmLength = 330; Arm->SocketOffset = FVector(0, 45, 62); Arm->bUsePawnControlRotation = true; Arm->bEnableCameraLag = true; Arm->CameraLagSpeed = 16; Arm->ProbeSize = 10;
	Camera = CreateDefaultSubobject<UCameraComponent>("Camera");
	Camera->SetupAttachment(Arm); Camera->SetFieldOfView(78);
	Gun = CreateDefaultSubobject<UStaticMeshComponent>("Gun");
	Gun->SetupAttachment(GetMesh(), TEXT("hand_r")); Gun->SetCollisionEnabled(ECollisionEnabled::NoCollision); Gun->SetRelativeLocationAndRotation(FVector(-9, 3, 0), FRotator(0, 90, 0)); Gun->SetVisibility(false);
}
void ACtCharacter::BeginPlay()
{
	Super::BeginPlay();
	FCtPeople::Dress(this, TEXT("Player"));
	Gun->SetStaticMesh(LoadObject<UStaticMesh>(nullptr, TEXT("/Game/City/Meshes/SM_Pistol")));
}
void ACtCharacter::Move(const FVector2D& Stick)
{
	if (Stick.IsNearlyZero() || !Controller) return;
	const FRotationMatrix R(FRotator(0, Controller->GetControlRotation().Yaw, 0));
	AddMovementInput(R.GetUnitAxis(EAxis::X), Stick.Y); AddMovementInput(R.GetUnitAxis(EAxis::Y), Stick.X);
}
void ACtCharacter::Tick(float Dt)
{
	Super::Tick(Dt); Hair.Tick(this, Dt);
	Cooldown -= Dt;
	if (Reload > 0) { Reload -= Dt; if (Reload <= 0) Ammo = 12; }
	const bool bAiming = bAim && bArmed;
	const bool bRunning = bSprint && !bAiming && !bWinded && GetVelocity().Size2D() > 100;
	Stamina = FMath::Clamp(Stamina + (bRunning ? -Dt / 14 : Dt / 6), 0.f, 1.f);
	if (Stamina <= 0) bWinded = true; else if (Stamina > 0.3f) bWinded = false;
	ACtGameMode* Mode = GetWorld()->GetAuthGameMode<ACtGameMode>(); const float Quick = Mode ? 1 + Mode->Rules.Lv[Ct::Agi] * 0.025f : 1;
	UCharacterMovementComponent* M = GetCharacterMovement();
	Step += M->IsMovingOnGround() && !IsHidden() ? GetVelocity().Size2D() * Dt : 0;
	if (Step > (bRunning ? 190 : 105)) { Step = 0; if (Mode) { const FVector At = GetActorLocation(); Mode->Play(TEXT("step"), &At, bRunning ? 0.4f : 0.2f, FMath::FRandRange(0.85f, 1.15f)); } }
	M->MaxWalkSpeed = bAiming ? 210 : bRunning ? 650 * Quick : bWalk ? 165 : 400;
	M->bOrientRotationToMovement = !bAiming;
	if (bAiming && Controller) SetActorRotation(FMath::RInterpTo(GetActorRotation(), FRotator(0, Controller->GetControlRotation().Yaw, 0), Dt, 16));
	const ACtController* By = Cast<ACtController>(Controller); const float Zoom = By ? By->Zoom : 1;
	Arm->TargetArmLength = FMath::FInterpTo(Arm->TargetArmLength, bAiming ? 145 : (330 + GetVelocity().Size2D() * 0.08f) * Zoom, Dt, 9);
	Arm->SocketOffset = FMath::VInterpTo(Arm->SocketOffset, bAiming ? FVector(0, 58, 66) : FVector(0, 45, 62), Dt, 9);
	Camera->SetFieldOfView(FMath::FInterpTo(Camera->FieldOfView, (Mode && Mode->Prefs() ? Mode->Prefs()->Fov : 80) + (bAiming ? -20 : bRunning ? 6 : 0), Dt, 8));
	Gun->SetVisibility(bArmed);
}
void ACtCharacter::Attack()
{
	if (Cooldown > 0 || Reload > 0) return;
	ACtGameMode* Mode = GetWorld()->GetAuthGameMode<ACtGameMode>();
	FCollisionQueryParams Q(SCENE_QUERY_STAT(CtShot), true, this); FHitResult H;
	if (!bArmed)
	{
		Cooldown = 0.55f; FCtPeople::Punch(this);
		const FVector A = GetActorLocation() + FVector(0, 0, 40);
		if (GetWorld()->SweepSingleByChannel(H, A, A + GetActorForwardVector() * 110, FQuat::Identity, ECC_Visibility, FCollisionShape::MakeSphere(32), Q))
			if (ACtNpc* N = Cast<ACtNpc>(H.GetActor())) { if (Mode) Mode->Play(TEXT("punch"), &A); N->Hurt(22 + (Mode ? Mode->Rules.Lv[Ct::Str] * 4.f : 0.f), GetActorForwardVector() * 260 + FVector(0, 0, 90)); if (Mode) Mode->Crime(N->bCop ? 1 : 0.35f); }
		return;
	}
	Cooldown = 0.19f;
	if (--Ammo <= 0) { Ammo = 0; Reload = 1.6f; if (Mode) Mode->Play(TEXT("reload")); }
	const FVector Eye = Camera->GetComponentLocation(), Way = FMath::VRandCone(Camera->GetForwardVector(), FMath::DegreesToRadians(bAim ? 0.35f : 2.2f));
	if (!bAim) SetActorRotation(FRotator(0, Way.Rotation().Yaw, 0));
	const FVector Start = Eye + Way * FVector::DotProduct(GetActorLocation() - Eye, Way); // nothing between the camera and the player gets hit
	FCtPeople::Flash(this, GetActorLocation() + GetActorForwardVector() * 65 + FVector(0, 0, 48));
	AddControllerPitchInput(-0.35f); AddControllerYawInput(FMath::FRandRange(-0.12f, 0.12f));
	int32 Best = 4; if (Mode) for (const auto& G : Mode->Rules.Guns.L) Best = FMath::Max(Best, (int32)Ct::Guns[G.first].Dmg);
	const FVector Me = GetActorLocation();
	if (Mode) { Mode->Play(TEXT("shot"), &Me, 0.8f, FMath::FRandRange(0.94f, 1.06f)); Mode->Crime(0.12f); Mode->Gunshot(GetActorLocation()); }
	if (!GetWorld()->LineTraceSingleByChannel(H, Start, Eye + Way * 20000, ECC_Visibility, Q)) return;
	if (ACtNpc* N = Cast<ACtNpc>(H.GetActor())) { const bool bHead = H.ImpactPoint.Z > N->GetActorLocation().Z + 58; N->Hurt(bHead ? 200.f : 14.f + Best * 5, Way * 320); if (Mode) Mode->Crime(N->bCop ? 1.3f : 0.9f); }
	else if (ACtCar* C = Cast<ACtCar>(H.GetActor())) { C->Hurt(9); C->Body->AddImpulseAtLocation(Way * 25000, H.ImpactPoint); }
}
