#include "CtController.h"
#include "CtCar.h"
#include "CtCharacter.h"
#include "CtCity.h"
#include "CtGameMode.h"
#include "CtSky.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "InputCoreTypes.h"
#include "Kismet/KismetSystemLibrary.h"

static FString Usd(int64 N) { return (N < 0 ? TEXT("-$") : TEXT("$")) + FText::AsNumber(FMath::Abs(N)).ToString(); }

ACtGameMode* ACtController::Mode() const { return GetWorld()->GetAuthGameMode<ACtGameMode>(); }
bool ACtController::InCar() const { return Cast<ACtCar>(GetPawn()) != nullptr; }
void ACtController::BeginPlay()
{
	Super::BeginPlay();
	SetInputMode(FInputModeGameOnly()); bShowMouseCursor = false;
	if (PlayerCameraManager) { PlayerCameraManager->ViewPitchMin = -65; PlayerCameraManager->ViewPitchMax = 45; }
	if (ACtGameMode* M = Mode()) M->Say(TEXT("Find a dealer or the Metro on the map. Orange rings are places you can use."), 9);
}

void ACtController::PlayerTick(float Dt)
{
	Super::PlayerTick(Dt);
	ACtGameMode* M = Mode();
	if (!M || !GetPawn() || bFrozen) return;
	if (bMenu) { MenuKeys(Dt); return; }
	if (Hit(EKeys::P, EKeys::Gamepad_Special_Right) || WasInputKeyJustPressed(EKeys::Tab)) { MenuPause(); return; }
	Look(Dt);
	if (InCar()) Driving(Dt); else OnFoot(Dt);
}

void ACtController::Look(float Dt)
{
	double X = 0, Y = 0; GetInputMouseDelta(X, Y);
	const auto Curve = [](float V) { return FMath::Abs(V) < 0.15f ? 0.f : FMath::Sign(V) * FMath::Square((FMath::Abs(V) - 0.15f) / 0.85f); };
	const ACtCharacter* C = Cast<ACtCharacter>(GetPawn()); const float Aim = C && C->bAim ? 0.55f : 1.f;
	const float Yaw = (float)X * 1.6f * Aim + Curve(GetInputAnalogKeyState(EKeys::Gamepad_RightX)) * 190 * Dt * Aim, Pitch = (float)Y * 1.3f * Aim + Curve(GetInputAnalogKeyState(EKeys::Gamepad_RightY)) * 120 * Dt * Aim;
	LookIdle = FMath::Abs(Yaw) + FMath::Abs(Pitch) > 0.02f ? 0 : LookIdle + Dt;
	FRotator R = GetControlRotation(); R.Yaw += Yaw; R.Pitch = FMath::Clamp(FRotator::NormalizeAxis(R.Pitch + Pitch), -65.0, 45.0); R.Roll = 0;
	if (const ACtCar* Car = Cast<ACtCar>(GetPawn())) if (LookIdle > 1.2f && FMath::Abs(Car->Speed()) > 250)
		R = FMath::RInterpTo(R, FRotator(-9, Car->GetActorRotation().Yaw + (Car->Speed() < -300 ? 180 : 0), 0), Dt, 2.6f); // swing back behind the car
	SetControlRotation(R);
}

void ACtController::OnFoot(float Dt)
{
	ACtCharacter* C = Cast<ACtCharacter>(GetPawn()); ACtGameMode* M = Mode();
	if (!C) return;
	const auto Key = [this](const FKey& K) { return IsInputKeyDown(K) ? 1.f : 0.f; };
	FVector2D S(Key(EKeys::D) - Key(EKeys::A) + GetInputAnalogKeyState(EKeys::Gamepad_LeftX), Key(EKeys::W) - Key(EKeys::S) + GetInputAnalogKeyState(EKeys::Gamepad_LeftY));
	if (S.Size() < 0.18f) S = FVector2D::ZeroVector;
	C->Move(S.GetClampedToMaxSize(1));
	C->bArmed = M->Rules.HasGun && C->bArmed;
	C->bSprint = IsInputKeyDown(EKeys::LeftShift) || IsInputKeyDown(EKeys::Gamepad_FaceButton_Bottom);
	C->bWalk = IsInputKeyDown(EKeys::LeftAlt);
	C->bAim = IsInputKeyDown(EKeys::RightMouseButton) || GetInputAnalogKeyState(EKeys::Gamepad_LeftTriggerAxis) > 0.3f;
	if (Hit(EKeys::SpaceBar, EKeys::Gamepad_FaceButton_Left)) C->Jump();
	if (Hit(EKeys::C, EKeys::Gamepad_LeftThumbstick)) { if (C->GetCharacterMovement()->IsCrouching()) C->UnCrouch(); else C->Crouch(); }
	if (Hit(EKeys::One, EKeys::Gamepad_LeftShoulder)) { if (M->Rules.HasGun) C->bArmed = !C->bArmed; else M->Say(TEXT("You have no gun. Ask in the back room.")); }
	if (WasInputKeyJustPressed(EKeys::R) && C->bArmed && C->Ammo < 12 && C->Reload <= 0) C->Reload = 1.6f;
	if (Hit(EKeys::LeftMouseButton, EKeys::Gamepad_RightTrigger)) C->Attack();

	FCtParked Parked; const FCtSpot* Spot = M->City->SpotNear(C->GetActorLocation());
	ACtCar* Near = nullptr; float Best = 420;
	for (TActorIterator<ACtCar> It(GetWorld()); It; ++It) { const float D = FVector::Dist2D(It->GetActorLocation(), C->GetActorLocation()); if (D < Best && It->Driver != ECtDriver::Police) { Best = D; Near = *It; } }
	Prompt = Spot ? FString::Printf(TEXT("E  %s"), *Spot->Name) : Near || M->City->FindParked(C->GetActorLocation(), 380, Parked) ? TEXT("F  Get in") : TEXT("");
	if (Hit(EKeys::E, EKeys::Gamepad_DPad_Right) && Spot) Use();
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
	if (Car && Car->Driver == ECtDriver::Traffic) M->Crime(1.1f);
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
	Car->SetNight(M->Sky && M->Sky->Night() > 0.3f);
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

/* ---------- menus ---------- */
void ACtController::Open(const FString& InTitle, TArray<FCtRow>&& InRows, TFunction<void()> InBack)
{
	if (Title != InTitle) { Pick = 0; Note.Reset(); }
	Title = InTitle; Rows = MoveTemp(InRows); Back = MoveTemp(InBack); bMenu = true; Prompt.Reset(); Pick = FMath::Clamp(Pick, 0, FMath::Max(0, Rows.Num() - 1));
	if (ACtCar* C = Cast<ACtCar>(GetPawn())) { C->Throttle = 0; C->bHandbrake = true; }
}
void ACtController::CloseMenu() { bMenu = false; Title.Reset(); Rows.Reset(); Back = nullptr; if (ACtGameMode* M = Mode()) M->SaveGame(); }
void ACtController::MenuKeys(float Dt)
{
	if (Rows.IsEmpty()) { CloseMenu(); return; }
	if (Hit(EKeys::Up, EKeys::Gamepad_DPad_Up) || WasInputKeyJustPressed(EKeys::W) || WasInputKeyJustPressed(EKeys::MouseScrollUp)) Pick = (Pick + Rows.Num() - 1) % Rows.Num();
	if (Hit(EKeys::Down, EKeys::Gamepad_DPad_Down) || WasInputKeyJustPressed(EKeys::S) || WasInputKeyJustPressed(EKeys::MouseScrollDown)) Pick = (Pick + 1) % Rows.Num();
	const bool bL = IsInputKeyDown(EKeys::Left) || IsInputKeyDown(EKeys::A) || IsInputKeyDown(EKeys::Gamepad_DPad_Left), bR = IsInputKeyDown(EKeys::Right) || IsInputKeyDown(EKeys::D) || IsInputKeyDown(EKeys::Gamepad_DPad_Right);
	if (bL != bR)
	{
		if (HoldTimer == 0 || HoldTimer > 0.35f) { const int32 Step = HoldTimer > 2.2f ? 10 : 1; if (HoldTimer > 0.35f) HoldTimer -= 0.05f; const TFunction<void(int32)> F = Rows[Pick].Change; if (F) F(bL ? -Step : Step); }
		HoldTimer += Dt;
	}
	else HoldTimer = 0;
	if (Hit(EKeys::Enter, EKeys::Gamepad_FaceButton_Bottom) || Hit(EKeys::E, EKeys::LeftMouseButton)) { const FCtRow R = Rows[Pick]; if (R.bOn && R.Go) R.Go(); return; }
	if (Hit(EKeys::BackSpace, EKeys::Gamepad_FaceButton_Right) || Hit(EKeys::RightMouseButton, EKeys::P) || WasInputKeyJustPressed(EKeys::Tab)) { const TFunction<void()> B = Back; if (B) B(); else CloseMenu(); }
}

void ACtController::Use()
{
	const FCtSpot* S = Mode()->City->SpotNear(GetPawn()->GetActorLocation());
	if (!S) return;
	if (Mode()->Stars() > 0) { Mode()->Say(TEXT("Not with the police after you.")); return; }
	if (S->Kind == TEXT("dealer")) MenuTrade();
	else if (S->Kind == TEXT("metro")) MenuMetro();
	else if (S->Kind == TEXT("doctor")) MenuDoctor();
	else if (S->Kind == TEXT("guns")) MenuGuns();
	else Mode()->Say(S->Name + TEXT(" opens in a later version."));
}
void ACtController::MenuTrade()
{
	Ct::State& R = Mode()->Rules; TArray<FCtRow> L; const bool bAway = R.At != Ct::Downtown;
	for (int32 G = 0; G < (int32)Ct::Goods.size(); G++)
	{
		const FString Name = UTF8_TO_TCHAR(Ct::Goods[G].Name); const int32 P = R.Now.Price[G], Held = R.Held[G];
		if (P) { FCtRow Row; Row.Label = Held ? FString::Printf(TEXT("%s  x%d"), *Name, Held) : Name; Row.Value = Usd(P); Row.Go = [this, G, Held]() { Amount = MAX_int32; MenuGood(G, Held > 0); }; L.Add(Row); }
		else if (Held) { FCtRow Row; Row.Label = FString::Printf(TEXT("%s  x%d"), *Name, Held); Row.Value = TEXT("No buyers here"); Row.bOn = false; L.Add(Row); }
	}
	Open(FString::Printf(TEXT("Prices in %s"), UTF8_TO_TCHAR(Ct::Places[R.At].Name)), MoveTemp(L), bAway ? TFunction<void()>([this]() { MenuPlatform(); }) : TFunction<void()>());
	Note.Reset(); for (const Ct::News& N : R.Now.Items) Note += FString(UTF8_TO_TCHAR(N.Text.c_str())) + TEXT(" ");
}
void ACtController::MenuGood(int32 G, bool bSell)
{
	Ct::State& R = Mode()->Rules; const int32 Most = bSell ? R.Held[G] : R.MaxBuy(G); Amount = FMath::Clamp<int64>(Amount, FMath::Min(1, Most), Most);
	const int64 P = R.Now.Price[G]; const FString Name = UTF8_TO_TCHAR(Ct::Goods[G].Name); const int32 N = (int32)Amount;
	FCtRow A; A.Label = bSell ? TEXT("Sell") : TEXT("Buy"); A.Value = FString::Printf(TEXT("<  %d  >   %s"), N, *Usd(P * N)); A.bOn = N > 0;
	A.Change = [this, G, bSell](int32 D) { Amount += D; if (Amount < 1) Amount = MAX_int32; MenuGood(G, bSell); };
	A.Go = [this, G, bSell, N]() { Ct::State& S = Mode()->Rules; if (bSell ? S.Sell(G, N) : S.Buy(G, N)) { Mode()->SaveGame(); MenuTrade(); } };
	FCtRow B; B.Label = bSell ? TEXT("Buy more instead") : TEXT("Sell instead"); B.bOn = bSell ? R.MaxBuy(G) > 0 : R.Held[G] > 0; B.Go = [this, G, bSell]() { Amount = MAX_int32; Pick = 0; MenuGood(G, !bSell); };
	TArray<FCtRow> L; L.Add(A); L.Add(B); Open(Name, MoveTemp(L), [this]() { MenuTrade(); });
	Note = FString::Printf(TEXT("Usual price %s to %s."), *Usd(Ct::Goods[G].Lo), *Usd(Ct::Goods[G].Hi)); if (R.Held[G]) Note += FString::Printf(TEXT(" You paid %s each."), *Usd((int64)R.Cost[G]));
	if (N == 0) Note += bSell ? TEXT("") : TEXT(" You have no room or not enough cash.");
}
void ACtController::MenuMetro()
{
	Ct::State& R = Mode()->Rules; TArray<FCtRow> L; const bool bLast = R.Day >= R.Days;
	for (int32 I = 0; I < (int32)Ct::Places.size(); I++) { FCtRow Row; Row.Label = UTF8_TO_TCHAR(Ct::Places[I].Name); Row.Value = I == R.At ? TEXT("Lie low for a day") : Ct::Places[I].Bank ? TEXT("Bank, loan shark") : TEXT(""); Row.bOn = !bLast; Row.Go = [this, I]() { Ride(I); }; L.Add(Row); }
	if (bLast) { FCtRow Row; Row.Label = TEXT("Cash out"); Row.Value = Usd(R.Net()); Row.Go = [this]() { ACtGameMode* M = Mode(); const FString End = Usd(M->Rules.Net()); M->NewRun(); CloseMenu(); M->Say(FString::Printf(TEXT("You finished with %s. A new run starts now."), *End), 12); }; L.Insert(Row, 0); }
	const bool bAway = R.At != Ct::Downtown; Open(TEXT("Metro"), MoveTemp(L), bAway ? TFunction<void()>([this]() { MenuPlatform(); }) : TFunction<void()>()); Note = bLast ? TEXT("This is the last day.") : TEXT("Every ride takes a day. Debt grows 10% and new prices come in.");
}
void ACtController::Ride(int32 To)
{
	ACtGameMode* M = Mode(); if (!M->Rules.Travel(To)) return;
	M->SaveGame();
	if (To == Ct::Downtown) { CloseMenu(); M->Say(FString::Printf(TEXT("Day %d. Downtown."), M->Rules.Day)); } else MenuPlatform();
}
void ACtController::MenuPlatform() // the other stops are not walkable yet, so you deal on the platform
{
	Ct::State& R = Mode()->Rules; const Ct::Place& P = Ct::Places[R.At]; TArray<FCtRow> L;
	auto Add = [&L](const TCHAR* A, const FString& B, TFunction<void()> F, bool bOn = true) { FCtRow Row; Row.Label = A; Row.Value = B; Row.Go = MoveTemp(F); Row.bOn = bOn; L.Add(Row); };
	Add(TEXT("Buy and sell"), TEXT(""), [this]() { MenuTrade(); });
	if (P.Bank) { Add(TEXT("Put money in the bank"), Usd(R.Bank), [this]() { Amount = MAX_int64; MenuMoney(0); }, R.Cash > 0); Add(TEXT("Take money out"), TEXT(""), [this]() { Amount = MAX_int64; MenuMoney(1); }, R.Bank > 0); }
	if (P.Shark) { Add(TEXT("Pay the loan shark"), Usd(R.Debt), [this]() { Amount = MAX_int64; MenuMoney(2); }, R.Debt > 0 && R.Cash > 0); Add(TEXT("Borrow more"), TEXT(""), [this]() { Amount = MAX_int64; MenuMoney(3); }, R.MaxBorrow() > 0); }
	Add(TEXT("Take the Metro"), TEXT(""), [this]() { MenuMetro(); });
	Open(FString::Printf(TEXT("%s, day %d"), UTF8_TO_TCHAR(P.Name), R.Day), MoveTemp(L), [this]() { MenuMetro(); }); Note = TEXT("You are on the platform. Ride to Downtown to walk around.");
}
void ACtController::MenuMoney(int32 Kind)
{
	Ct::State& R = Mode()->Rules; const int64 Most = Kind == 0 ? R.Cash : Kind == 1 ? R.Bank : Kind == 2 ? FMath::Min(R.Cash, R.Debt) : R.MaxBorrow(); Amount = FMath::Clamp<int64>(Amount, FMath::Min<int64>(1, Most), Most);
	static const TCHAR* Names[] = {TEXT("Deposit"), TEXT("Withdraw"), TEXT("Repay"), TEXT("Borrow")}; const int64 N = Amount;
	FCtRow A; A.Label = Names[Kind]; A.Value = FString::Printf(TEXT("<  %s  >"), *Usd(N)); A.bOn = N > 0; A.Change = [this, Kind, Most](int32 D) { const int64 Step = FMath::Max<int64>(1, Most / 20); Amount += D * Step; if (Amount < 1) Amount = 1; MenuMoney(Kind); };
	A.Go = [this, Kind, N]() { Ct::State& S = Mode()->Rules; if (Kind == 0) S.Deposit(N); else if (Kind == 1) S.Withdraw(N); else if (Kind == 2) S.Repay(N); else S.Borrow(N); Mode()->SaveGame(); MenuPlatform(); };
	TArray<FCtRow> L; L.Add(A); Open(Names[Kind], MoveTemp(L), [this]() { MenuPlatform(); });
}
void ACtController::MenuDoctor()
{
	Ct::State& R = Mode()->Rules; const int64 Price = (int64)(100 - R.Health) * 30; FCtRow A; A.Label = TEXT("Get patched up"); A.Value = Usd(Price); A.bOn = R.Health < 100 && R.Cash >= Price;
	A.Go = [this, Price]() { Mode()->Rules.Cash -= Price; Mode()->Rules.Health = 100; CloseMenu(); }; TArray<FCtRow> L; L.Add(A); Open(TEXT("Doctor"), MoveTemp(L)); Note = R.Health >= 100 ? TEXT("You are fine. Go away.") : TEXT("No names, no paperwork.");
}
void ACtController::MenuGuns()
{
	Ct::State& R = Mode()->Rules; FCtRow A; A.Label = TEXT("Pistol"); A.Value = R.HasGun ? TEXT("You have one") : Usd(2900); A.bOn = !R.HasGun && R.Cash >= 2900 && R.Free() >= 4;
	A.Go = [this]() { Mode()->Rules.Cash -= 2900; Mode()->Rules.HasGun = true; CloseMenu(); Mode()->Say(TEXT("Press 1 to draw it, hold the right mouse button to aim.")); }; TArray<FCtRow> L; L.Add(A); Open(TEXT("Back room"), MoveTemp(L)); Note = TEXT("It takes up 4 pockets.");
}
void ACtController::MenuPause()
{
	TArray<FCtRow> L; FCtRow A; A.Label = TEXT("Back to the street"); A.Go = [this]() { CloseMenu(); }; L.Add(A);
	FCtRow B; B.Label = TEXT("Start a new run"); B.Go = [this]() { CloseMenu(); Mode()->NewRun(); }; L.Add(B);
	FCtRow C; C.Label = TEXT("Save and quit"); C.Go = [this]() { CloseMenu(); UKismetSystemLibrary::QuitGame(this, this, EQuitPreference::Quit, false); }; L.Add(C);
	Open(TEXT("Crosstown"), MoveTemp(L)); Note = TEXT("WASD move, mouse look, Shift sprint, Space jump, C crouch, F car, E use, 1 gun, right mouse aim, left mouse attack.");
}
