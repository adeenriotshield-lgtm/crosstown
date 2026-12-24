#include "CtGameMode.h"
#include "CtCar.h"
#include "CtCharacter.h"
#include "CtCity.h"
#include "CtController.h"
#include "CtHUD.h"
#include "CtNpc.h"
#include "CtSky.h"
#include "Engine/World.h"
#include "Kismet/GameplayStatics.h"

static const TCHAR* SaveName = TEXT("Crosstown");

ACtGameMode::ACtGameMode()
{
	PrimaryActorTick.bCanEverTick = true;
	DefaultPawnClass = ACtCharacter::StaticClass();
	PlayerControllerClass = ACtController::StaticClass();
	HUDClass = ACtHUD::StaticClass();
}

void ACtGameMode::EnsureWorld()
{
	if (City) return;
	City = GetWorld()->SpawnActor<ACtCity>();
	Sky = GetWorld()->SpawnActor<ACtSky>();
	if (!City->Build()) Say(TEXT("The city files are missing. Close Unreal and run Setup.bat."), 60);
	Rules.Begin(FMath::Rand32());
	if (UCtSave* S = Cast<UCtSave>(UGameplayStatics::LoadGameFromSlot(SaveName, 0)))
		if (Rules.Load(TCHAR_TO_UTF8(*S->Rules))) Sky->Hour = S->Hour;
	for (const FCtSpot& S : City->Spots) if (S.Name.Len() && S.Kind != TEXT("metro"))
	{
		const FVector Behind(0, 0, 95);
		if (ACtNpc* N = GetWorld()->SpawnActorDeferred<ACtNpc>(ACtNpc::StaticClass(), FTransform(FRotator(0, FMath::FRandRange(0.f, 360.f), 0), S.At + Behind), nullptr, nullptr, ESpawnActorCollisionHandlingMethod::AlwaysSpawn))
		{
			N->FinishSpawning(FTransform(FRotator(0, FMath::FRandRange(0.f, 360.f), 0), S.At + Behind)); N->Setup(City, false, true);
		}
	}
}
void ACtGameMode::StartPlay() { EnsureWorld(); Super::StartPlay(); }
void ACtGameMode::RestartPlayer(AController* Player)
{
	EnsureWorld();
	const FCtSpot* S = City->Spot(TEXT("start"));
	RestartPlayerAtTransform(Player, FTransform(FRotator(0, 160, 0), (S ? S->At : FVector::ZeroVector) + FVector(0, 0, 110)));
	if (Player) Player->SetControlRotation(FRotator(-6, 160, 0));
}
void ACtGameMode::NewRun() { Rules.Begin(FMath::Rand32()); Wanted = 0; SaveGame(); Say(TEXT("Thirty days, $2,000 and a loan shark who can count.")); }
void ACtGameMode::SaveGame()
{
	UCtSave* S = Cast<UCtSave>(UGameplayStatics::CreateSaveGameObject(UCtSave::StaticClass()));
	S->Rules = UTF8_TO_TCHAR(Rules.Save().c_str()); S->Hour = Sky ? Sky->Hour : 16.8f;
	UGameplayStatics::SaveGameToSlot(S, SaveName, 0);
}
void ACtGameMode::Say(const FString& Text, float Seconds) { Message = Text; MessageFor = Seconds; }

void ACtGameMode::Crime(float Amount)
{
	Wanted = FMath::Min(5.4f, Wanted + Amount * (1 + Rules.Heat / 200)); LastSeen = FMath::Min(LastSeen, 4.f);
}
void ACtGameMode::Gunshot(const FVector& At) { for (ACtNpc* N : Walkers) if (IsValid(N) && FVector::Dist(N->GetActorLocation(), At) < 4500) N->Scare(At); }
void ACtGameMode::Arresting(float Dt)
{
	const APawn* P = UGameplayStatics::GetPlayerPawn(this, 0);
	if (P && P->GetVelocity().Size() < 120 && Stars() < 3) Arrest += Dt * 2; // Tick takes one back
	if (Arrest > 1.6f) EndScene(true);
}
void ACtGameMode::HurtPlayer(float Damage)
{
	if (bEnding) return;
	Rules.Health = FMath::Max(0, Rules.Health - FMath::RoundToInt32(Damage));
	if (Rules.Health <= 0) EndScene(false);
}
void ACtGameMode::EndScene(bool bBusted)
{
	if (bEnding) return;
	bEnding = true; Banner = bBusted ? TEXT("BUSTED") : TEXT("WASTED"); BannerFor = 4; Arrest = 0;
	if (ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0))) { C->CloseMenu(); C->bFrozen = true; }
}
void ACtGameMode::GoTo(const TCHAR* Spot)
{
	ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0));
	const FCtSpot* S = City->Spot(Spot);
	if (!C || !S) return;
	C->LeaveCar(true);
	if (APawn* P = C->GetPawn()) P->SetActorLocation(S->At + FVector(150, 0, 110), false, nullptr, ETeleportType::TeleportPhysics);
	C->bFrozen = false;
}

ACtCar* ACtGameMode::SpawnCar(const FString& Mesh, const FLinearColor& Paint, const FTransform& Where, uint8 Driver)
{
	FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
	ACtCar* C = GetWorld()->SpawnActor<ACtCar>(ACtCar::StaticClass(), Where, P);
	if (!C) return nullptr;
	C->Setup(City, Mesh, Paint, (ECtDriver)Driver); C->SetNight(bNight); Cars.Add(C);
	return C;
}

static bool OutOfSight(const UWorld* World, const FVector& At, float Near, float Always)
{
	const APlayerCameraManager* Eye = UGameplayStatics::GetPlayerCameraManager(World, 0);
	if (!Eye) return false;
	const FVector To = At - Eye->GetCameraLocation(); const float D = To.Size();
	return D > Always || (D > Near && FVector::DotProduct(To / D, Eye->GetCameraRotation().Vector()) < 0.45f);
}

void ACtGameMode::Tick(float Dt)
{
	Super::Tick(Dt);
	MessageFor -= Dt; LastSeen += Dt; Arrest = FMath::Max(0.f, Arrest - Dt);
	if (BannerFor > 0 && (BannerFor -= Dt) <= 0)
	{
		const bool bBusted = Banner == TEXT("BUSTED");
		if (bBusted) Rules.Busted(); else Rules.Wasted();
		Wanted = 0; bEnding = false;
		for (ACtCar* C : Cars) if (IsValid(C) && C->Driver == ECtDriver::Police) C->Destroy();
		for (ACtNpc* N : Walkers) if (IsValid(N) && N->bCop) N->Destroy();
		GoTo(TEXT("doctor")); SaveGame();
		Say(bBusted ? TEXT("They kept everything in your coat and a quarter of your cash.") : TEXT("The hospital took a tenth of your cash."), 7);
	}
	if (Wanted > 0 && LastSeen > 10) Wanted = FMath::Max(0.f, Wanted - Dt * 0.22f);
	if (!City || !UGameplayStatics::GetPlayerPawn(this, 0)) return;
	const float Night = Sky->Night(); City->SetNight(Night);
	if ((Night > 0.3f) != bNight) { bNight = Night > 0.3f; for (ACtCar* C : Cars) if (IsValid(C)) C->SetNight(bNight); }
	if ((TrafficTimer -= Dt) <= 0) { TrafficTimer = 0.6f; Traffic(); }
	if ((PeopleTimer -= Dt) <= 0) { PeopleTimer = 0.3f; People(); }
	if ((PoliceTimer -= Dt) <= 0) { PoliceTimer = 2.2f; Police(); }
}

void ACtGameMode::Traffic()
{
	const FVector Me = UGameplayStatics::GetPlayerPawn(this, 0)->GetActorLocation();
	int32 Count = 0;
	for (int32 I = Cars.Num() - 1; I >= 0; I--)
	{
		ACtCar* C = Cars[I];
		if (!IsValid(C)) { Cars.RemoveAt(I); continue; }
		if (C->Driver == ECtDriver::Player) continue;
		const FVector At = C->GetActorLocation(); const float D = FVector::Dist2D(At, Me);
		const bool bLost = C->Driver == ECtDriver::Police ? Stars() == 0 && D > 9000 : D > 24000 || (C->StuckFor > 25 && D > 3500) || (C->Driver == ECtDriver::Empty && D > 16000);
		if (At.Z < -2000 || (bLost && OutOfSight(GetWorld(), At, 5000, 22000))) { C->Destroy(); Cars.RemoveAt(I); continue; }
		if (C->Driver == ECtDriver::Traffic) Count++;
	}
	const Ct::Grid& G = City->Grid;
	for (int32 Try = 0; Try < 12 && Count < 34; Try++)
	{
		const int32 I = FMath::RandRange(0, G.CrossX() - 1), J = FMath::RandRange(0, G.CrossY() - 1), D = FMath::RandRange(0, 3), L = FMath::RandRange(0, 1);
		if (!G.Inside(I + G.StepX(D), J + G.StepY(D))) continue;
		const Ct::Vec A = G.ExitPoint(I, J, D, L), B = G.StopPoint(I + G.StepX(D), J + G.StepY(D), D, L), P = A + (B - A) * FMath::FRandRange(0.f, 0.6f);
		const FVector At(P.X, P.Y, 12); const float Gap = FVector::Dist2D(At, Me);
		if (Gap < 4500 || Gap > 21000 || !OutOfSight(GetWorld(), At, 4500, 13000)) continue;
		bool bFree = true; for (ACtCar* C : Cars) if (IsValid(C) && FVector::Dist2D(C->GetActorLocation(), At) < 900) { bFree = false; break; }
		if (!bFree) continue;
		static const FLinearColor Paints[] = {FLinearColor(0.8f, 0.8f, 0.78f), FLinearColor(0.02f, 0.02f, 0.025f), FLinearColor(0.32f, 0.33f, 0.35f), FLinearColor(0.42f, 0.02f, 0.02f), FLinearColor(0.03f, 0.07f, 0.22f), FLinearColor(0.75f, 0.5f, 0.03f)};
		static const TCHAR* Kinds[] = {TEXT("SM_CarSedan"), TEXT("SM_CarSUV"), TEXT("SM_CarSedan"), TEXT("SM_CarSport")};
		const Ct::Vec W = Ct::Grid::Dir(D);
		if (ACtCar* C = SpawnCar(Kinds[FMath::RandRange(0, 3)], Paints[FMath::RandRange(0, 5)], FTransform(FRotator(0, FMath::RadiansToDegrees(FMath::Atan2(W.Y, W.X)), 0), At), (uint8)ECtDriver::Traffic)) { C->SetRoute(I, J, D, L); C->Body->SetPhysicsLinearVelocity(FVector(W.X, W.Y, 0) * 800); Count++; }
	}
}

void ACtGameMode::People()
{
	const FVector Me = UGameplayStatics::GetPlayerPawn(this, 0)->GetActorLocation();
	int32 Count = 0;
	for (int32 I = Walkers.Num() - 1; I >= 0; I--)
	{
		ACtNpc* N = Walkers[I];
		if (!IsValid(N)) { Walkers.RemoveAt(I); continue; }
		const FVector At = N->GetActorLocation(); const float D = FVector::Dist2D(At, Me);
		if (At.Z < -1500 || N->DeadFor > 40 || (D > 13000 && !N->bCop) || (N->bCop && (D > 16000 || (Stars() == 0 && OutOfSight(GetWorld(), At, 2500, 9000))))) { N->Destroy(); Walkers.RemoveAt(I); continue; }
		if (!N->bCop && !N->IsDead()) Count++;
	}
	const int32 Most = bNight ? 22 : 46;
	for (int32 Try = 0; Try < 8 && Count < Most; Try++)
	{
		const int32 I = FMath::RandRange(1, City->Grid.NX - 2), J = FMath::RandRange(1, City->Grid.NY - 2), K = FMath::RandRange(0, 3);
		const FVector A = ACtNpc::CornerOf(City, I, J, K), B = ACtNpc::CornerOf(City, I, J, (K + 1) % 4), At = FMath::Lerp(A, B, FMath::FRand()); const float D = FVector::Dist2D(At, Me);
		if (D > 11500 || !OutOfSight(GetWorld(), At, 1800, 8000)) continue;
		FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::DontSpawnIfColliding;
		if (ACtNpc* N = GetWorld()->SpawnActor<ACtNpc>(At, FRotator(0, FMath::FRandRange(0.f, 360.f), 0), P)) { N->Setup(City, false, false); N->SetWalk(I, J, K); Walkers.Add(N); Count++; }
	}
}

void ACtGameMode::Police()
{
	const int32 S = Stars();
	APawn* Player = UGameplayStatics::GetPlayerPawn(this, 0); const FVector Me = Player->GetActorLocation();
	int32 Count = 0, OnFoot = 0;
	for (ACtNpc* N : Walkers) if (IsValid(N) && N->bCop && !N->IsDead()) OnFoot++;
	for (ACtCar* C : Cars)
	{
		if (!IsValid(C) || C->Driver != ECtDriver::Police) continue;
		if (S == 0) { C->Driver = ECtDriver::Empty; continue; }
		Count++;
		const float D = FVector::Dist2D(C->GetActorLocation(), Me);
		if (D < 6000) Seen();
		if (D > 1700 || C->bCopsOut || Cast<ACtCar>(Player) || FMath::Abs(C->Speed()) > 200 || OnFoot > 7) continue;
		C->bCopsOut = true;
		for (int32 Side : {-1, 1})
		{
			FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AdjustIfPossibleButAlwaysSpawn;
			if (ACtNpc* N = GetWorld()->SpawnActor<ACtNpc>(C->GetActorLocation() + C->GetActorRightVector() * Side * 170 + FVector(0, 0, 100), C->GetActorRotation(), P)) { N->Setup(City, true, false); Walkers.Add(N); OnFoot++; }
		}
	}
	static const int32 Want[] = {0, 1, 2, 4, 6, 8};
	const Ct::Grid& G = City->Grid;
	for (int32 Try = 0; Try < 20 && Count < Want[S]; Try++)
	{
		const int32 I = FMath::RandRange(0, G.CrossX() - 1), J = FMath::RandRange(0, G.CrossY() - 1), D = FMath::RandRange(0, 3);
		if (!G.Inside(I + G.StepX(D), J + G.StepY(D))) continue;
		const Ct::Vec P = G.ExitPoint(I, J, D, 0), W = Ct::Grid::Dir(D); const FVector At(P.X, P.Y, 12); const float Gap = FVector::Dist2D(At, Me);
		if (Gap < 6000 || Gap > 19000 || !OutOfSight(GetWorld(), At, 6000, 14000)) continue;
		if (ACtCar* C = SpawnCar(TEXT("SM_CarPolice"), FLinearColor(0.015f, 0.017f, 0.02f), FTransform(FRotator(0, FMath::RadiansToDegrees(FMath::Atan2(W.Y, W.X)), 0), At), (uint8)ECtDriver::Police)) { C->SetRoute(I, J, D, 0); Count++; }
		break;
	}
}
