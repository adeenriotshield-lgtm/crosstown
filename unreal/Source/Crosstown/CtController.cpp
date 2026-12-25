#include "CtController.h"
#include "CtCar.h"
#include "CtCharacter.h"
#include "CtCity.h"
#include "CtGameMode.h"
#include "CtNpc.h"
#include "CtSky.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "InputCoreTypes.h"
#include "Kismet/KismetSystemLibrary.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"
#include "Components/SkeletalMeshComponent.h"

ACtGameMode* ACtController::Mode() const { return GetWorld()->GetAuthGameMode<ACtGameMode>(); }
bool ACtController::InCar() const { return Cast<ACtCar>(GetPawn()) != nullptr; }
void ACtController::BeginPlay()
{
	Super::BeginPlay();
	SetInputMode(FInputModeGameOnly()); bShowMouseCursor = false;
	if (PlayerCameraManager) { PlayerCameraManager->ViewPitchMin = -65; PlayerCameraManager->ViewPitchMax = 45; }
	OpenTitle();
	if (FParse::Param(FCommandLine::Get(), TEXT("CtCheck"))) CheckStep = 0;
}
/** Started with -CtCheck: crouches, stands, opens the menus, takes a picture of each and quits. Use -saveddirsuffix=Check with it to leave the real save alone. */
void ACtController::Check(float Dt)
{
	ACtCharacter* C = Cast<ACtCharacter>(GetPawn()); if (!C || (CheckFor += Dt) < (CheckStep ? 2.5f : 12.f)) return;
	CheckFor = 0;
	const auto Shot = [](const TCHAR* Name) { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Check") / Name, true, false); };
	const auto Feet = [this, C](const TCHAR* When) { FHitResult H; FCollisionQueryParams Q(SCENE_QUERY_STAT(CtFeet), true, C); const FVector A = C->GetActorLocation(); GetWorld()->LineTraceSingleByChannel(H, A, A - FVector(0, 0, 400), ECC_Visibility, Q); UE_LOG(LogTemp, Display, TEXT("CtCheck %s: feet are %.1f cm above the ground"), When, C->GetMesh()->GetComponentLocation().Z - H.ImpactPoint.Z); };
	switch (CheckStep++)
	{
	case 0: CloseAll(); break;
	case 1: Feet(TEXT("standing")); Shot(TEXT("1_standing.png")); break;
	case 2: C->Crouch(); break;
	case 3: Feet(TEXT("crouched")); C->UnCrouch(); break;
	case 4: Feet(TEXT("stood up again")); Shot(TEXT("2_after_crouch.png")); break;
	case 5: Show([this]() { PagePause(); }); SetPause(true); break;
	case 6: Shot(TEXT("3_pause.png")); break;
	case 7: Show([this]() { PageSettings(); }); break;
	case 8: Shot(TEXT("4_settings.png")); break;
	case 9: Show([this]() { PageGraphics(); }); break;
	case 10: Shot(TEXT("5_graphics.png")); break;
	case 11: Back(); Show([this]() { PageDisplay(); }); break;
	case 12: Shot(TEXT("6_display.png")); break;
	case 13: CloseAll(); UE_LOG(LogTemp, Display, TEXT("CtCheck paused after closing: %d"), GetWorld()->IsPaused() ? 1 : 0); break;
	default: UKismetSystemLibrary::QuitGame(this, this, EQuitPreference::Quit, false);
	}
}

void ACtController::PlayerTick(float Dt)
{
	Super::PlayerTick(Dt);
	ACtGameMode* M = Mode();
	if (CheckStep >= 0) { Check(Dt); return; }
	if (!M || !GetPawn() || bFrozen) return;
	if (bMenu) { MenuKeys(Dt); return; }
	if (Hit(EKeys::P, EKeys::Gamepad_Special_Right) || Hit(EKeys::Tab, EKeys::Escape)) { Show([this]() { PagePause(); }); SetPause(true); return; }
	Look(Dt);
	if (InCar()) Driving(Dt); else OnFoot(Dt);
}

void ACtController::Look(float Dt)
{
	double X = 0, Y = 0; GetInputMouseDelta(X, Y);
	const auto Curve = [](float V) { return FMath::Abs(V) < 0.15f ? 0.f : FMath::Sign(V) * FMath::Square((FMath::Abs(V) - 0.15f) / 0.85f); };
	const ACtCharacter* C = Cast<ACtCharacter>(GetPawn()); const float Aim = C && C->bAim ? 0.55f : 1.f;
	const UCtSave* S = Mode()->Prefs(); const float Mouse = (S ? S->MouseSpeed : 1) * Aim, Pad = (S ? S->PadSpeed : 1) * Dt * Aim, Up = S && S->bInvert ? -1.f : 1.f;
	const float Yaw = (float)X * 1.6f * Mouse + Curve(GetInputAnalogKeyState(EKeys::Gamepad_RightX)) * 190 * Pad, Pitch = Up * ((float)Y * 1.3f * Mouse + Curve(GetInputAnalogKeyState(EKeys::Gamepad_RightY)) * 120 * Pad);
	LookIdle = FMath::Abs(Yaw) + FMath::Abs(Pitch) > 0.02f ? 0 : LookIdle + Dt;
	FRotator R = GetControlRotation(); R.Yaw += Yaw; R.Pitch = FMath::Clamp(FRotator::NormalizeAxis(R.Pitch + Pitch), -65.0, 45.0); R.Roll = 0;
	if (const ACtCar* Car = Cast<ACtCar>(GetPawn())) if (LookIdle > 1.2f && FMath::Abs(Car->Speed()) > 250)
		R = FMath::RInterpTo(R, FRotator(-9, Car->GetActorRotation().Yaw + (Car->Speed() < -300 ? 180 : 0), 0), Dt, 2.6f); // swing back behind the car
	SetControlRotation(R);
}

static FString SpotName(const Ct::State& R, const FCtSpot& S) { return S.Kind == TEXT("crew") ? FString(UTF8_TO_TCHAR(Ct::Crews[Ct::State::CrewAt(R.At)].Name)) : S.Name; }

void ACtController::OnFoot(float Dt)
{
	ACtCharacter* C = Cast<ACtCharacter>(GetPawn()); ACtGameMode* M = Mode();
	if (!C) return;
	const auto Key = [this](const FKey& K) { return IsInputKeyDown(K) ? 1.f : 0.f; };
	FVector2D S(Key(EKeys::D) - Key(EKeys::A) + GetInputAnalogKeyState(EKeys::Gamepad_LeftX), Key(EKeys::W) - Key(EKeys::S) + GetInputAnalogKeyState(EKeys::Gamepad_LeftY));
	if (S.Size() < 0.18f) S = FVector2D::ZeroVector;
	C->Move(S.GetClampedToMaxSize(1));
	C->bArmed = M->Rules.GunCount() > 0 && C->bArmed;
	C->bSprint = IsInputKeyDown(EKeys::LeftShift) || IsInputKeyDown(EKeys::Gamepad_FaceButton_Bottom);
	C->bWalk = IsInputKeyDown(EKeys::LeftAlt);
	C->bAim = IsInputKeyDown(EKeys::RightMouseButton) || GetInputAnalogKeyState(EKeys::Gamepad_LeftTriggerAxis) > 0.3f;
	if (Hit(EKeys::SpaceBar, EKeys::Gamepad_FaceButton_Left)) C->Jump();
	if (Hit(EKeys::C, EKeys::Gamepad_LeftThumbstick)) { if (C->GetCharacterMovement()->IsCrouching()) C->UnCrouch(); else C->Crouch(); }
	if (Hit(EKeys::One, EKeys::Gamepad_LeftShoulder)) { if (M->Rules.GunCount() > 0) C->bArmed = !C->bArmed; else M->Say(TEXT("You have no gun. The gun shop is in Venice.")); }
	if (WasInputKeyJustPressed(EKeys::R) && C->bArmed && C->Ammo < 12 && C->Reload <= 0) C->Reload = 1.6f;
	if (Hit(EKeys::LeftMouseButton, EKeys::Gamepad_RightTrigger)) C->Attack();

	FCtParked Parked; const FCtSpot* Spot = M->City->SpotNear(C->GetActorLocation());
	ACtCar* Near = nullptr; float Best = 420;
	for (TActorIterator<ACtCar> It(GetWorld()); It; ++It) { const float D = FVector::Dist2D(It->GetActorLocation(), C->GetActorLocation()); if (D < Best && It->Driver != ECtDriver::Police) { Best = D; Near = *It; } }
	ACtNpc* Person = nullptr; Best = 260;
	if (!Spot && !M->Rules.Classic && M->Stars() == 0) for (TActorIterator<ACtNpc> It(GetWorld()); It; ++It) { const float D = FVector::Dist2D(It->GetActorLocation(), C->GetActorLocation()); if (D < Best && !It->bCop && !It->bStill && !It->IsDead() && !It->IsAfraid()) { Best = D; Person = *It; } }
	const bool bCar = Near || M->City->FindParked(C->GetActorLocation(), 380, Parked);
	Prompt = Spot ? FString::Printf(TEXT("E  %s"), *SpotName(M->Rules, *Spot)) : Person ? (bCar ? TEXT("E  Talk      F  Get in") : TEXT("E  Talk")) : bCar ? TEXT("F  Get in") : TEXT("");
	if (Hit(EKeys::E, EKeys::Gamepad_DPad_Right) && (Spot || Person)) { if (Spot) Use(); else Talk(Person); }
	else if (Hit(EKeys::F, EKeys::Gamepad_FaceButton_Top)) EnterCar();
}

void ACtController::Driving(float Dt)
{
	ACtCar* C = Cast<ACtCar>(GetPawn());
	const auto Key = [this](const FKey& K) { return IsInputKeyDown(K) ? 1.f : 0.f; };
	C->Throttle = FMath::Clamp(Key(EKeys::W) - Key(EKeys::S) + GetInputAnalogKeyState(EKeys::Gamepad_RightTriggerAxis) - GetInputAnalogKeyState(EKeys::Gamepad_LeftTriggerAxis), -1.f, 1.f);
	const float Stick = GetInputAnalogKeyState(EKeys::Gamepad_LeftX);
	C->Steer = FMath::Clamp(Key(EKeys::D) - Key(EKeys::A) + (FMath::Abs(Stick) > 0.12f ? Stick : 0), -1.f, 1.f);
	C->bHandbrake = IsInputKeyDown(EKeys::SpaceBar) || IsInputKeyDown(EKeys::Gamepad_RightShoulder);
	Prompt = TEXT("");
	if (C->GetActorUpVector().Z < 0.2f && FMath::Abs(C->Speed()) < 100) { Prompt = TEXT("R  Turn the car over"); if (WasInputKeyJustPressed(EKeys::R)) C->SetActorLocationAndRotation(C->GetActorLocation() + FVector(0, 0, 120), FRotator(0, C->GetActorRotation().Yaw, 0), false, nullptr, ETeleportType::TeleportPhysics); }
	if (Hit(EKeys::F, EKeys::Gamepad_FaceButton_Top)) LeaveCar(false);
}

void ACtController::EnterCar()
{
	ACtGameMode* M = Mode(); ACtCharacter* C = Cast<ACtCharacter>(GetPawn());
	if (!C) return;
	ACtCar* Car = nullptr; float Best = 420;
	for (TActorIterator<ACtCar> It(GetWorld()); It; ++It) { const float D = FVector::Dist2D(It->GetActorLocation(), C->GetActorLocation()); if (D < Best && It->Driver != ECtDriver::Police && FMath::Abs(It->Speed()) < 700) { Best = D; Car = *It; } }
	if (Car && Car->Driver == ECtDriver::Traffic) { M->Crime(1.1f); M->Rules.Judge(-2); }
	if (!Car)
	{
		FCtParked P;
		if (!M->City->FindParked(C->GetActorLocation(), 380, P)) return;
		M->City->TakeParked(P);
		Car = M->SpawnCar(P.Mesh.ToString(), P.Paint, FTransform(P.Where.GetRotation(), P.Where.GetLocation() + FVector(0, 0, 8)), (uint8)ECtDriver::Empty);
		if (FMath::FRand() < 0.35f) { M->Crime(1.05f); M->Say(TEXT("Somebody saw you take that car.")); }
	}
	if (!Car) return;
	Walker = C; C->SetActorHiddenInGame(true); C->SetActorEnableCollision(false); C->GetCharacterMovement()->DisableMovement();
	C->AttachToActor(Car, FAttachmentTransformRules::SnapToTargetNotIncludingScale);
	Car->Driver = ECtDriver::Player; Possess(Car); SetControlRotation(FRotator(-9, Car->GetActorRotation().Yaw, 0));
	Car->SetNight(M->Sky && M->Sky->Night() > 0.3f); M->Play(TEXT("door"));
}
void ACtController::LeaveCar(bool bForce)
{
	ACtCar* Car = Cast<ACtCar>(GetPawn());
	if (!Car || !Walker || (!bForce && FMath::Abs(Car->Speed()) > 500)) return;
	Car->Throttle = Car->Steer = 0; Car->Driver = ECtDriver::Empty;
	Walker->DetachFromActor(FDetachmentTransformRules::KeepWorldTransform);
	FVector Out = Car->GetActorLocation() - Car->GetActorRightVector() * 175 + FVector(0, 0, 110); FHitResult H; FCollisionQueryParams Q(SCENE_QUERY_STAT(CtOut), false, Car); Q.AddIgnoredActor(Walker);
	if (GetWorld()->SweepSingleByChannel(H, Car->GetActorLocation() + FVector(0, 0, 190), Out, FQuat::Identity, ECC_Pawn, FCollisionShape::MakeCapsule(34, 90), Q)) Out = Car->GetActorLocation() + Car->GetActorRightVector() * 175 + FVector(0, 0, 110);
	Walker->SetActorLocationAndRotation(Out, FRotator(0, Car->GetActorRotation().Yaw, 0), false, nullptr, ETeleportType::TeleportPhysics);
	Walker->SetActorHiddenInGame(false); Walker->SetActorEnableCollision(true); Walker->GetCharacterMovement()->SetMovementMode(MOVE_Falling);
	Possess(Walker); Walker = nullptr;
}

