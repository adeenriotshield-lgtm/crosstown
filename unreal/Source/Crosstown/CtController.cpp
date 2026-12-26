#include "CtController.h"
#include "CtCar.h"
#include "CtCharacter.h"
#include "CtCity.h"
#include "CtGameMode.h"
#include "CtNpc.h"
#include "CtPeople.h"
#include "CtSky.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "InputCoreTypes.h"
#include "Kismet/KismetSystemLibrary.h"
#include "Misc/App.h"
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
/** Started with -CtCheck: walks through the new things, takes a picture of each and quits. Use -saveddirsuffix=Check with it to leave the real save alone. */
void ACtController::Check(float Dt)
{
	static float Pace = 0.02f; const float Took = (float)FApp::GetDeltaTime(); if (Took < 0.2f) Pace += (Took - Pace) * 0.02f;
	static bool bJog = false; if (ACtCharacter* Jog = bJog ? Cast<ACtCharacter>(GetPawn()) : nullptr) { Jog->bSprint = true; Jog->Move(FVector2D(1, 0)); }
	ACtGameMode* M = Mode(); if (!M || !GetPawn() || !M->City || M->RideLeft() > 0 || (CheckFor += (float)FApp::GetDeltaTime()) < (CheckStep ? 2.f : 12.f)) return;
	CheckFor = 0; int32 N = 0; const int32 At = CheckStep++; ACtCharacter* C = Cast<ACtCharacter>(GetPawn());
	UE_LOG(LogTemp, Display, TEXT("CtCheck step %d, menu %d, paused %d"), At, bMenu ? 1 : 0, GetWorld()->IsPaused() ? 1 : 0);
	const auto Now = [&]() { return N++ == At; };
	const auto Shot = [](const TCHAR* Name) { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Check") / Name, true, false); };
	const auto Go = [&](const FVector& To, float Yaw, float Pitch) { GetPawn()->SetActorLocationAndRotation(To + FVector(0, 0, 110), FRotator(0, Yaw, 0), false, nullptr, ETeleportType::TeleportPhysics); SetControlRotation(FRotator(Pitch, Yaw, 0)); };
	const auto Feet = [&](const TCHAR* When) { if (!C) return; FHitResult H; FCollisionQueryParams Q(SCENE_QUERY_STAT(CtFeet), true, C); const FVector A = C->GetActorLocation(); GetWorld()->LineTraceSingleByChannel(H, A, A - FVector(0, 0, 400), ECC_Visibility, Q); UE_LOG(LogTemp, Display, TEXT("CtCheck %s: feet are %.1f cm above the ground"), When, C->GetMesh()->GetComponentLocation().Z - H.ImpactPoint.Z); };
	const FCtSpot* Shop = M->City->Spots.FindByPredicate([](const FCtSpot& S) { return S.bShop && S.Kind == TEXT("dealer"); }); const FVector Inward = Shop ? (Shop->Keeper - Shop->At).GetSafeNormal2D() : FVector(1, 0, 0); const float InYaw = (float)Inward.Rotation().Yaw;
	if (Now()) M->StartRun(0);
	if (Now()) CloseAll();
	if (Now()) { M->Rules.Q.clear(); M->Rules.Cash = 60000; CloseAll(); Feet(TEXT("standing")); M->Sky->Hour = 15.5f; if (C) SetControlRotation(FRotator(-4, C->GetActorRotation().Yaw + 180, 0)); }
	if (Now()) Shot(TEXT("01_player.png"));
	if (Now() && Shop) Go(Shop->At - Inward * 1500, InYaw, 3);
	if (Now()) Shot(TEXT("02_shop_front.png"));
	// a camera of its own for the things that need a close look
	static TWeakObjectPtr<ACameraActor> Eye;
	const auto Look = [&](const FVector& From, const FVector& To, float Fov) { if (!Eye.IsValid()) Eye = GetWorld()->SpawnActor<ACameraActor>(From, FRotator::ZeroRotator); if (Eye.IsValid()) { Eye->SetActorLocationAndRotation(From, (To - From).Rotation()); Eye->GetCameraComponent()->SetFieldOfView(Fov); Eye->GetCameraComponent()->bConstrainAspectRatio = false; SetViewTarget(Eye.Get()); } };
	const auto Window = [&](int32 Nth, double Along) { FVector Stand, Glass; const bool bFound = M->City->ShopWindow(GetPawn()->GetActorLocation(), Nth, Stand, Glass); UE_LOG(LogTemp, Display, TEXT("CtCheck shop window %d found: %d"), Nth, bFound ? 1 : 0); if (bFound) { const FVector Out = (Stand - Glass).GetSafeNormal2D(); Look(Stand + Out * 120 + FVector(-Out.Y, Out.X, 0) * Along, Glass, 80); } };
	if (Now()) Window(0, 0);
	if (Now()) Shot(TEXT("18_window.png"));
	if (Now()) Window(3, 420);
	if (Now()) Shot(TEXT("19_windows.png"));
	if (Now() && Shop)   // six strangers in a row in front of the shop, then one face
	{
		const FVector Side(-Inward.Y, Inward.X, 0), Mid = Shop->At - Inward * 420; FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
		for (int32 K = 0; K < 6; K++) if (ACtNpc* X = GetWorld()->SpawnActor<ACtNpc>(Mid + Side * (K - 2.5) * 75 + FVector(0, 0, 110), FRotator(0, InYaw + 180, 0), P)) { X->Setup(M->City, false, true); X->SetLifeSpan(12); }
		Look(Mid - Inward * 330 + FVector(0, 0, 150), Mid + FVector(0, 0, 100), 75);
	}
	if (Now()) Shot(TEXT("20_people.png"));
	if (Now() && Shop) { const FVector Side(-Inward.Y, Inward.X, 0), Mid = Shop->At - Inward * 420; Look(Mid - Inward * 95 + Side * 75 + FVector(0, 0, 162), Mid + Side * 37 + FVector(0, 0, 158), 50); }
	if (Now()) Shot(TEXT("21_faces.png"));
	// hair up close: the player and somebody with long hair, first still, then a moment after a shove
	static TWeakObjectPtr<ACtNpc> Long; const FVector Side2(-Inward.Y, Inward.X, 0);
	if (Now() && Shop && C) { Go(Shop->At - Inward * 760, InYaw + 180, -4); FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn; if (ACtNpc* X = GetWorld()->SpawnActor<ACtNpc>(Shop->At - Inward * 760 + Side2 * 90 + FVector(0, 0, 110), FRotator(0, InYaw + 180, 0), P)) { X->Setup(M->City, false, true); FCtPeople::Dress(X, TEXT("Grey")); X->SetLifeSpan(16); Long = X; } }
	if (Now() && C) { const FVector Me = C->GetActorLocation() + FVector(0, 0, 74); Look(Me - Inward * 95 - Side2 * 60 + FVector(0, 0, 12), Me, 40); }
	if (Now()) Shot(TEXT("22_hair.png"));
	if (Now() && C) { C->Hair.Speed = Inward * 200; CheckFor = 1.93f; }
	if (Now()) Shot(TEXT("23_hair_moving.png"));
	if (Now() && Long.IsValid()) { const FVector Me = Long->GetActorLocation() + FVector(0, 0, 52); Look(Me + Inward * 85 + Side2 * 55, Me, 42); }
	if (Now()) Shot(TEXT("26_long_hair.png"));
	if (Now() && Long.IsValid()) { Long->Hair.Speed = Inward * 200 + Side2 * 60; CheckFor = 1.93f; }
	if (Now()) Shot(TEXT("27_long_moving.png"));
	if (Now()) { SetViewTarget(GetPawn()); const FCtSpot* Start = M->City->Spot(TEXT("start")); if (Start) Go(Start->At, 90, -2); bJog = true; }
	if (Now()) { Shot(TEXT("28_running.png")); if (C) UE_LOG(LogTemp, Display, TEXT("CtCheck hair trails %.1f cm at %.0f cm/s"), FVector::Dist(C->Hair.At, C->Hair.Last), C->GetVelocity().Size2D()); }
	if (Now()) { bJog = false; ZoomTo = Zoom = 1; if (C) C->bSprint = false; const FCtSpot* Start = M->City->Spot(TEXT("start")); if (Start) Go(Start->At, 90, -4); }
	if (Now()) Shot(TEXT("24_street.png"));
	if (Now()) { for (int32 G = 0; G < 12; G++) if (M->Rules.Price(G)) { Ct::Action A; A.T = "buy"; A.G = G; A.N = FMath::Min(3, M->Rules.MaxBuy(G)); if (A.N > 0) { M->Rules.Act(A); for (auto& X : M->Rules.Cost.L) X.second *= 0.4; } } Show([this]() { PageTrade(); }); }
	if (Now()) SellUp();
	if (Now()) { M->Sold(12400, false); M->Sold(31000, true); M->Pop(TEXT("Hustler"), 1, true); CheckFor = 1.4f; }
	if (Now()) Shot(TEXT("25_deal.png"));
	if (Now()) { M->Rules.Q.clear(); CloseAll(); }
	if (Now() && Shop) Go(Shop->At - Inward * 240, InYaw, -6);
	if (Now()) Shot(TEXT("03_shop_inside.png"));
	if (Now()) { if (M->City->Shown.Num()) { const FCtShown& S = M->City->Shown[8]; Go(S.Stand, (float)(S.At - S.Stand).Rotation().Yaw, -14); } }
	if (Now()) { OnFoot(0.01f); UE_LOG(LogTemp, Display, TEXT("CtCheck prompt at the shelf: %s"), *Prompt); Shot(TEXT("04_goods.png")); }
	if (Now()) { Go(M->City->Spots[0].At, 40, -4); OpenPhone(); }
	if (Now()) Shot(TEXT("05_phone.png"));
	if (Now()) { Show([this]() { PageContacts(); }); const int32 Here = M->Rules.At; Show([this, Here]() { PageChat(Here); }); Send(Here, TEXT("What's good today?"), Quote(Here)); }
	if (Now()) Shot(TEXT("06_chat.png"));
	if (Now()) { UE_LOG(LogTemp, Display, TEXT("CtCheck dealer comes: %d"), M->CallDealer() ? 1 : 0); CloseAll(); }
	if (Now()) CheckFor = -14;
	if (Now()) { const ACtNpc* D = M->Runner(); if (D) SetControlRotation(FRotator(-4, (D->GetActorLocation() - GetPawn()->GetActorLocation()).Rotation().Yaw, 0)); UE_LOG(LogTemp, Display, TEXT("CtCheck dealer is %.0f cm away"), D ? FVector::Dist2D(D->GetActorLocation(), GetPawn()->GetActorLocation()) : -1.0); }
	if (Now()) Shot(TEXT("07_dealer.png"));
	if (Now() && M->City->Exits.Num()) { const FCtExit& E = M->City->Exits[0]; const FVector In = E.Out * -1.0; if (ACtCar* Car = M->SpawnCar(ACtCar::Pick(0.5f, false), FLinearColor(0.42f, 0.02f, 0.02f), FTransform(FRotator(0, (float)E.Out.Rotation().Yaw, 0), E.At + In * 2600 + FVector(0, 0, 12)), 0)) { Car->Driver = ECtDriver::Empty; Board(Car); } }
	if (Now()) Shot(TEXT("08_exit.png"));
	if (Now()) { if (ACtCar* Car = Cast<ACtCar>(GetPawn())) Car->SetActorLocation(M->City->Exits[0].At + M->City->Exits[0].Out * 200 + FVector(0, 0, 12), false, nullptr, ETeleportType::TeleportPhysics); AtExit(); }
	if (Now()) Shot(TEXT("09_where_to.png"));
	// every car side by side, then the parked ones
	if (Now() && InCar())
	{
		LeaveCar(true); const FCtExit& E = M->City->Exits[0]; const FVector In = E.Out * -1.0, Side(-E.Out.Y, E.Out.X, 0);
		static const FLinearColor Coat[] = {FLinearColor(0.8f, 0.8f, 0.78f), FLinearColor(0.02f, 0.02f, 0.025f), FLinearColor(0.42f, 0.02f, 0.02f), FLinearColor(0.03f, 0.07f, 0.22f)};
		for (int32 K = 0; K < 10; K++) M->SpawnCar(K == 9 ? ACtCar::Cop() : ACtCar::Pick((K * 2.6f + 0.1f) / 23, false), Coat[K % 4], FTransform(FRotator(0, (float)E.Out.Rotation().Yaw + 35, 0), E.At + In * (900 + K / 2 * 640) + Side * (K % 2 ? 330 : -330) + FVector(0, 0, 12)), (uint8)ECtDriver::Empty);
		CloseAll(); bAtExit = false; if (GetPawn()) { GetPawn()->SetActorLocation(E.At + FVector(0, 0, 420), false, nullptr, ETeleportType::TeleportPhysics); SetControlRotation(FRotator(-16, (float)In.Rotation().Yaw, 0)); }
	}
	if (Now()) Shot(TEXT("16_cars.png"));
	if (Now()) { FCtParked P; if (GetPawn() && M->City->FindParked(GetPawn()->GetActorLocation(), 20000, P)) { const FVector Face = P.Where.GetRotation().GetRightVector(); Go(P.Where.GetLocation() - Face * 520 + P.Where.GetRotation().GetForwardVector() * 420, (float)(Face - P.Where.GetRotation().GetForwardVector() * 0.8).Rotation().Yaw, -8); } }
	if (Now()) Shot(TEXT("17_parked.png"));
	if (Now()) { FCtParked P; if (GetPawn() && M->City->FindParked(GetPawn()->GetActorLocation(), 20000, P)) { GetPawn()->SetActorLocation(P.Where.GetLocation() - P.Where.GetRotation().GetRightVector() * 230 + FVector(0, 0, 110)); EnterCar(); UE_LOG(LogTemp, Display, TEXT("CtCheck took %s: driving %d"), *P.Mesh, InCar() ? 1 : 0); CloseAll(); } }
	if (Now()) { if (ACtCar* Car = Cast<ACtCar>(GetPawn())) { const FVector V = Car->GetActorLocation(); UE_LOG(LogTemp, Display, TEXT("CtCheck car sits at height %.1f, leaning %.2f"), V.Z, Car->GetActorUpVector().Z); } }
	if (Now()) M->Sky->Hour = 11;
	if (Now()) { bAtExit = false; M->DriveTo(4); }
	if (Now()) { M->Rules.Q.clear(); M->Rules.Fight.On = false; CloseAll(); UE_LOG(LogTemp, Display, TEXT("CtCheck arrived at place %d, day %d, driving %d"), M->City->Place, M->Rules.Day, InCar() ? 1 : 0); }
	if (Now()) Shot(TEXT("10_arrived.png"));
	if (Now()) { Show([this]() { PagePause(); }); SetPause(true); }
	if (Now()) Shot(TEXT("11_pause.png"));
	if (Now()) Show([this]() { PageGraphics(); });
	if (Now()) Shot(TEXT("12_graphics.png"));
	if (Now()) CloseAll();
	// how fast it can go with the limit off, at three render scales
	static const float Scales[] = {70, 80, 100};
	for (int32 K = 0; K < 3; K++)
	{
		if (Now()) { ConsoleCommand(TEXT("t.MaxFPS 0")); ConsoleCommand(FString::Printf(TEXT("r.ScreenPercentage %d"), (int32)Scales[K])); }
		if (Now()) Pace = 0.02f;
		if (Now()) UE_LOG(LogTemp, Display, TEXT("CtCheck scale %d: %.1f pictures a second"), (int32)Scales[K], 1 / FMath::Max(0.001f, Pace));
	}
	if (Now()) { ConsoleCommand(TEXT("t.MaxFPS 60")); ConsoleCommand(TEXT("r.ScreenPercentage 80")); }
	if (Now()) Show([this]() { PagePicture(); });
	if (Now()) Shot(TEXT("15_picture.png"));
	if (Now()) CloseAll();
	if (Now()) M->Sky->Hour = 17.2f;
	if (Now()) Shot(TEXT("13_sunset.png"));
	if (Now()) M->Sky->Hour = 22;
	if (Now()) Shot(TEXT("14_night.png"));
	if (Now()) { UE_LOG(LogTemp, Display, TEXT("CtCheck finished")); UKismetSystemLibrary::QuitGame(this, this, EQuitPreference::Quit, false); }
}

void ACtController::PlayerTick(float Dt)
{
	Super::PlayerTick(Dt);
	ACtGameMode* M = Mode();
	if (CheckStep >= 0) { Check(Dt); Pointer(); return; }
	Pointer();
	if (!M || !GetPawn() || bFrozen) return;
	if (bMenu) { MenuKeys(Dt); return; }
	if (Hit(EKeys::P, EKeys::Gamepad_Special_Right) || Hit(EKeys::Tab, EKeys::Escape)) { Show([this]() { PagePause(); }); SetPause(true); return; }
	if (Hit(EKeys::T, EKeys::Gamepad_DPad_Up)) { OpenPhone(); return; }
	if (AtExit()) return;
	Look(Dt);
	if (InCar()) Driving(Dt); else OnFoot(Dt);
}

bool ACtController::AtExit()
{
	ACtGameMode* M = Mode(); APawn* P = GetPawn(); const FCtExit* E = M->City->ExitAt(P->GetActorLocation());
	if (!E) { bAtExit = false; return false; }
	if (M->Stars() > 0) { M->Say(TEXT("Lose the police before you leave town."), 1); return false; }
	ACtCar* Car = Cast<ACtCar>(P); if (Car) Car->Body->SetPhysicsLinearVelocity(FVector::ZeroVector);
	if (!bAtExit) { bAtExit = true; Show([this]() { PageMetro(true); }); return true; }
	// changed your mind: facing back into town, on the right-hand side of the road
	bAtExit = false; const FVector In = E->Out * -1.0, Right(-In.Y, In.X, 0); const float Yaw = (float)In.Rotation().Yaw;
	P->SetActorLocationAndRotation(E->At + In * 700 + Right * 340 + FVector(0, 0, Car ? 15 : 110), FRotator(0, Yaw, 0), false, nullptr, ETeleportType::TeleportPhysics); SetControlRotation(FRotator(-9, Yaw, 0)); return true;
}

void ACtController::Look(float Dt)
{
	double X = 0, Y = 0; GetInputMouseDelta(X, Y);
	const auto Curve = [](float V) { return FMath::Abs(V) < 0.15f ? 0.f : FMath::Sign(V) * FMath::Square((FMath::Abs(V) - 0.15f) / 0.85f); };
	const ACtCharacter* C = Cast<ACtCharacter>(GetPawn()); const float Aim = C && C->bAim ? 0.55f : 1.f;
	const UCtSave* S = Mode()->Prefs(); const float Mouse = (S ? S->MouseSpeed : 1) * Aim, Pad = (S ? S->PadSpeed : 1) * Dt * Aim, Up = S && S->bInvert ? -1.f : 1.f;
	const float Yaw = (float)X * 1.6f * Mouse + Curve(GetInputAnalogKeyState(EKeys::Gamepad_RightX)) * 190 * Pad, Pitch = Up * ((float)Y * 1.3f * Mouse + Curve(GetInputAnalogKeyState(EKeys::Gamepad_RightY)) * 120 * Pad);
	LookIdle = FMath::Abs(Yaw) + FMath::Abs(Pitch) > 0.02f ? 0 : LookIdle + Dt;
	if (!bMenu) { if (WasInputKeyJustPressed(EKeys::MouseScrollUp)) ZoomTo = FMath::Max(0.4f, ZoomTo * 0.86f); if (WasInputKeyJustPressed(EKeys::MouseScrollDown)) ZoomTo = FMath::Min(2.6f, ZoomTo * 1.16f); }
	Zoom = FMath::FInterpTo(Zoom, ZoomTo, Dt, 10);
	if (ACtCar* Mine = Cast<ACtCar>(GetPawn())) Mine->SetZoom(Zoom);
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
	const FCtShown* Shown = M->Stars() == 0 ? M->City->ShownNear(C->GetActorLocation()) : nullptr; ACtNpc* Dealer = M->Runner();
	if (!IsValid(Dealer) || Dealer->IsDead() || M->Stars() > 0 || FVector::Dist2D(Dealer->GetActorLocation(), C->GetActorLocation()) > 330) Dealer = nullptr;
	if (Shown || Dealer)
	{
		const int32 G = Shown ? Shown->Good : 0; const int64 Price = Shown ? M->Rules.Price(G) : 1; const FString What = Shown ? FString(UTF8_TO_TCHAR(M->Rules.Name(G).c_str())) : FString();
		Prompt = !Shown ? TEXT("E  Trade with ") + ACtGameMode::WhoName(M->Rules.At) : Price ? FString::Printf(TEXT("E  %s  $%s"), *What, *FText::AsNumber(Price).ToString()) : What + TEXT(" is sold out today");
		if (Price && Hit(EKeys::E, EKeys::Gamepad_DPad_Right)) { if (Shown) { const bool bHave = M->Rules.Inv.Get(G) > 0; Show([this, G, bHave]() { PageGood(G, bHave); }); } else Show([this]() { PageTrade(); }); }
		return;
	}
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
	const ACtNpc* Dealer = Mode()->Runner();
	if (IsValid(Dealer) && !Dealer->IsDead() && Mode()->Stars() == 0 && FMath::Abs(C->Speed()) < 120 && FVector::Dist2D(Dealer->GetActorLocation(), C->GetActorLocation()) < 480) { Prompt = TEXT("E  Trade with ") + ACtGameMode::WhoName(Mode()->Rules.At); if (Hit(EKeys::E, EKeys::Gamepad_DPad_Right)) { Show([this]() { PageTrade(); }); return; } }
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
		Car = M->SpawnCar(P.Mesh, P.Paint, FTransform(P.Where.GetRotation(), P.Where.GetLocation() + FVector(0, 0, 8)), (uint8)ECtDriver::Empty);
		if (FMath::FRand() < 0.35f) { M->Crime(1.05f); M->Say(TEXT("Somebody saw you take that car.")); }
	}
	if (Car) Board(Car);
}
void ACtController::Board(ACtCar* Car)
{
	ACtGameMode* M = Mode(); ACtCharacter* C = Cast<ACtCharacter>(GetPawn()); if (!C) return;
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

