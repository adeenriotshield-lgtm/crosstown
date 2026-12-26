#include "CtGameMode.h"
#include "AssetCompilingManager.h"
#include "CtCar.h"
#include "CtCharacter.h"
#include "CtCity.h"
#include "CtController.h"
#include "CtHUD.h"
#include "CtNpc.h"
#include "CtSky.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Components/AudioComponent.h"
#include "GameFramework/GameUserSettings.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/DateTime.h"
#include "Sound/SoundAttenuation.h"
#include "Sound/SoundBase.h"

static const TCHAR* SaveName = TEXT("Crosstown");

ACtGameMode::ACtGameMode()
{
	PrimaryActorTick.bCanEverTick = true;
	DefaultPawnClass = ACtCharacter::StaticClass();
	PlayerControllerClass = ACtController::StaticClass();
	HUDClass = ACtHUD::StaticClass();
}

static int64 Today() { const FDateTime N = FDateTime::Now(); return (int64)N.GetYear() * 10000 + N.GetMonth() * 100 + N.GetDay(); }

void ACtGameMode::EnsureWorld()
{
	if (City) return;
	Sky = GetWorld()->SpawnActor<ACtSky>();
	Store = Cast<UCtSave>(UGameplayStatics::LoadGameFromSlot(SaveName, 0));
	if (!Store) Store = Cast<UCtSave>(UGameplayStatics::CreateSaveGameObject(UCtSave::StaticClass()));
	bLoaded = Rules.Load(TCHAR_TO_UTF8(*Store->Rules)); Sky->Hour = Store->Hour;
	if (Store->Tuned < 1)
	{	// new recommended graphics, unless this player chose their own render scale
		Store->Tuned = 1; float Part = 0, Now = 0, Low = 0, High = 0; UGameUserSettings* G = UGameUserSettings::GetGameUserSettings();
		if (G) G->GetResolutionScaleInformationEx(Part, Now, Low, High);
		if (G && FMath::Abs(Now - 70) < 1) { G->SetResolutionScaleValueEx(80); G->SetPostProcessingQuality(3); G->ApplyNonResolutionSettings(); G->SaveSettings(); }
	}
	Falloff = NewObject<USoundAttenuation>(this);
	Falloff->Attenuation.AttenuationShapeExtents = FVector(350, 0, 0); Falloff->Attenuation.FalloffDistance = 6500;
	LoadPlace(Rules.At);
}
/** Clears one neighborhood away and builds another. */
void ACtGameMode::LoadPlace(int32 Place)
{
	ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0));
	if (C) C->LeaveCar(true);
	for (ACtCar* X : Cars) if (IsValid(X)) X->Destroy();
	for (ACtNpc* X : Walkers) if (IsValid(X)) X->Destroy();
	for (ACtNpc* X : Keepers) if (IsValid(X)) X->Destroy();
	if (IsValid(Dealer)) Dealer->Destroy();
	Dealer = nullptr; bWay = false;
	Cars.Reset(); Walkers.Reset(); Keepers.Reset(); Wanted = 0;
	if (City) City->Destroy();
	City = GetWorld()->SpawnActor<ACtCity>();
	if (!City->Build(Place)) Say(TEXT("The city files are missing. Close Unreal and run Setup.bat."), 60);
	for (const FCtSpot& S : City->Spots) if (S.Name.Len() && S.Kind != TEXT("metro"))
	{
		const FTransform At(FRotator(0, S.bShop ? S.Facing : FMath::FRandRange(0.f, 360.f), 0), S.bShop ? S.Keeper + FVector(0, 0, 94.5) : S.At + FVector(0, 0, 97)); // a keeper stands still behind the counter
		if (ACtNpc* N = GetWorld()->SpawnActorDeferred<ACtNpc>(ACtNpc::StaticClass(), At, nullptr, nullptr, ESpawnActorCollisionHandlingMethod::AlwaysSpawn)) { N->FinishSpawning(At); N->Setup(City, false, true); if (S.bShop) N->GetCharacterMovement()->DisableMovement(); Keepers.Add(N); }
	}
	GoTo(TEXT("start"));
#if WITH_EDITOR
	FAssetCompilingManager::Get().FinishAllCompilation(); // the first start after an import: drawing half-prepared meshes can hang the graphics card
#endif
}
void ACtGameMode::StartPlay() { EnsureWorld(); Super::StartPlay(); }
void ACtGameMode::RestartPlayer(AController* Player)
{
	EnsureWorld();
	const FCtSpot* S = City->Spot(TEXT("start"));
	RestartPlayerAtTransform(Player, FTransform(FRotator(0, 160, 0), (S ? S->At : FVector::ZeroVector) + FVector(0, 0, 110)));
	if (Player) Player->SetControlRotation(FRotator(-6, 160, 0));
}

/* ---------- runs ---------- */
void ACtGameMode::StartRun(int32 Kind)
{
	const int64 Day = Today(); const std::vector<int> Known(Store->Known.GetData(), Store->Known.GetData() + Store->Known.Num());
	Rules.Begin(Kind == 3 ? Ct::Hash({Day, 3}) : FMath::Rand32(), Kind == 2, Kind == 1 ? 60 : 30, Known); if (Kind == 3) Rules.Daily = Day;
	Wanted = 0; Streak = 0; TopNet = 0; Pops.Reset(); bLoaded = true; bLayLow = false; SaveGame(); StartRide();
}
void ACtGameMode::Ride(int32 To)
{
	ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0));
	bLayLow = To == Rules.At; Ct::Action A; A.T = "travel"; A.I = To;
	if (!Rules.Act(A)) { Play(TEXT("bad")); return; }
	if (Rules.Over.On) Finished();
	SaveGame(); if (C) C->CloseAll();
	StartRide();
}
void ACtGameMode::DriveTo(int32 To)
{
	const ACtCar* Car = Cast<ACtCar>(UGameplayStatics::GetPlayerPawn(this, 0));
	RoadCar = Car ? Car->Kind : FString(); if (Car) { RoadPaint = Car->Colour; RoadHealth = Car->Health; }
	const int32 Was = Rules.Day; bByRoad = true; Ride(To); if (Rules.Day == Was) bByRoad = false;
}
void ACtGameMode::StartRide()
{
	Riding = 1.2f; bMoved = false; bArriving = bByRoad; NewsFor = 0; Play(TEXT("ride")); if (!bLayLow && !bByRoad) Play(TEXT("train"));
	if (ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0))) C->bFrozen = true;
}
void ACtGameMode::Arrived()
{
	TopNet = FMath::Max(TopNet, Rules.Net()); int64 By = 0; if (!Rules.Over.On && Ahead(By)) Pop(TEXT("$") + FText::AsNumber(FMath::Abs(By)).ToString() + (By < 0 ? TEXT(" behind your best run") : TEXT(" ahead of your best run")), By < 0 ? -1 : 1);
	NewsFor = 16; bByRoad = false; MorningTexts(); }
FString ACtGameMode::RulesName() const { return Rules.Daily ? TEXT("Daily") : Rules.Classic ? TEXT("Classic '84") : Rules.Days > 30 ? TEXT("Long haul") : TEXT("Modern"); }
int64 ACtGameMode::NextRank(int64 Net) { static const int64 Steps[] = {1, 25000, 100000, 400000, 1000000, 3000000, 10000000}; for (const int64 S : Steps) if (Net < S) return S; return 0; }
void ACtGameMode::Pop(const FString& T, int32 Tone, bool bBig) { FCtPop P; P.Text = T; P.Tone = Tone; P.bBig = bBig; Pops.Add(P); while (Pops.Num() > 5) Pops.RemoveAt(0); }
void ACtGameMode::Sold(int64 Gain, bool bRecord)
{
	const auto Usd = [](int64 N) { return TEXT("$") + FText::AsNumber(FMath::Abs(N)).ToString(); };
	Streak = Gain > 0 ? Streak + 1 : 0;
	Pop((Gain < 0 ? TEXT("-") : TEXT("+")) + Usd(Gain) + (Streak > 1 ? FString::Printf(TEXT("   %d in a row"), Streak) : FString()), Gain < 0 ? -1 : 1);
	if (bRecord && Gain > 0) Pop(TEXT("Best sale yet"), 1);
	const int64 Net = Rules.Net();
	if (Net > TopNet) { if (Net > 0 && Ct::State::Rank(Net) != Ct::State::Rank(TopNet)) { Pop(UTF8_TO_TCHAR(Ct::State::Rank(Net).c_str()), 1, true); Play(TEXT("good")); } TopNet = Net; }
}
bool ACtGameMode::Ahead(int64& By) const
{
	const FString Name = RulesName();
	if (Store) for (const FCtScore& S : Store->Scores) if (S.Rules == Name && S.Days.Num()) { if (!S.Days.IsValidIndex(Rules.Day - 1) || Rules.Day < 2) return false; By = Rules.Worth() - S.Days[Rules.Day - 1]; return true; }
	return false;
}
void ACtGameMode::Finished()
{
	FCtScore S; S.Net = Rules.Over.Net; S.Day = Rules.Day; S.bDead = Rules.Over.Dead; S.Daily = Rules.Daily; S.Rules = RulesName(); for (const int64 V : Rules.Hist) S.Days.Add(V);
	OldBest = 0; for (const FCtScore& X : Store->Scores) if (X.Rules == S.Rules) { OldBest = X.Net; break; }
	int32 At = 0; LastPlace = 1; while (At < Store->Scores.Num() && Store->Scores[At].Net >= S.Net) { if (Store->Scores[At].Rules == S.Rules) LastPlace++; At++; }
	Store->Scores.Insert(S, At); if (Store->Scores.Num() > 50) Store->Scores.SetNum(50);
	Play(S.bDead ? TEXT("bad") : TEXT("end")); SaveGame();
}
void ACtGameMode::SaveKnown() { for (int K : Rules.Known) Store->Known.AddUnique(K); SaveGame(); }
/* ---------- the phone ---------- */
FString ACtGameMode::WhoName(int32 Who)
{
	static const TCHAR* const Dealers[] = {TEXT("Chuy"), TEXT("Roxy"), TEXT("Sage"), TEXT("Marcus"), TEXT("Coral"), TEXT("Dutch"), TEXT("Preston"), TEXT("Tina")};
	return Who < 100 ? FString(Dealers[Who & 7]) : Who == ECtWho::Shark ? TEXT("Sal, loans") : Who == ECtWho::Crew ? TEXT("The block") : Who == ECtWho::Work ? TEXT("The lab") : TEXT("City alerts");
}
void ACtGameMode::Text(int32 Who, const FString& What, bool bMine)
{
	if (!Store) return;
	FCtText T; T.Who = Who; T.Day = Rules.Day; T.bMine = bMine; T.bNew = !bMine; T.Text = What; Store->Texts.Add(T);
	while (Store->Texts.Num() > 160) Store->Texts.RemoveAt(0);
}
void ACtGameMode::ReadTexts(int32 Who) { if (Store) for (FCtText& T : Store->Texts) if (T.Who == Who) T.bNew = false; }
int32 ACtGameMode::Unread(int32 Who) const { int32 N = 0; if (Store) for (const FCtText& T : Store->Texts) if (T.bNew && (Who < 0 || T.Who == Who)) N++; return N; }
void ACtGameMode::MorningTexts()
{
	if (!Store || !bLoaded || Rules.Over.On) return;
	if (Store->TextRun != (int64)Rules.Seed || Rules.Day < Store->TextDay) { Store->Texts.Reset(); Store->TextRun = (int64)Rules.Seed; Store->TextDay = 0; }
	if (Store->TextDay >= Rules.Day) return;
	Store->TextDay = Rules.Day; const int32 Was = Unread(); const FString Owed = TEXT("$") + FText::AsNumber(Rules.Debt).ToString();
	bool bKnown = false; for (const FCtText& T : Store->Texts) bKnown = bKnown || T.Who == Rules.At;
	if (!bKnown) Text(Rules.At, FString(TEXT("Heard you are in ")) + UTF8_TO_TCHAR(Ct::Places[Rules.At].Name) + TEXT(". I am the one to see here. Text me and I will come to you."));
	for (const Ct::News& N : Rules.Items) Text(Rules.At, FString(UTF8_TO_TCHAR(N.Text.c_str())) + (N.Dir > 0 ? TEXT(" If you are holding, sell today.") : TEXT(" Good day to stock up.")));
	if (Rules.Debt > 0 && (Rules.Day == 1 || Rules.Day % 4 == 0)) Text(ECtWho::Shark, Rules.Day == 1 ? Owed + TEXT(". That is what you owe me, and it grows every day. Boyle Heights, when you have it.") : Rules.Day > 12 && !Rules.Classic ? Owed + TEXT(". I am done waiting. My people are looking for you.") : Owed + TEXT(" now. Tick tock."));
	for (const Ct::Tip& T : Rules.Tips) if (T.Day == Rules.Day && T.At != Rules.At) Text(ECtWho::Tips, FString(TEXT("Today: ")) + UTF8_TO_TCHAR(Rules.TipText(T).c_str()));
	if (!Rules.Classic) { for (int32 C = 0; C < 3; C++) if (Rules.RaidedFor(C, Rules.Day) && !Rules.RaidedFor(C, Rules.Day - 1)) Text(ECtWho::Tips, FString(UTF8_TO_TCHAR(Ct::Crews[C].Name)) + TEXT(" raided overnight. Their goods will cost more for a few days."));
		if (Rules.DealNow().Good >= 0 && Rules.Rep[Ct::State::CrewAt(Rules.At)] >= 25) Text(ECtWho::Crew, TEXT("Got something set aside for you. Come by.")); }
	if (Rules.Batch.On && Rules.Day == Rules.Batch.Ready) Text(ECtWho::Work, TEXT("Your batch is done. Pick it up in Long Beach."));
	if (Rules.Day == Rules.Days) Text(ECtWho::Tips, TEXT("Last day. Sell everything, pay what you owe, then cash out at the Metro."));
	if (Unread() > Was) Play(TEXT("tap"));
	SaveGame();
}
bool ACtGameMode::HasPlayed() { const bool bWas = Store->bHelped; Store->bHelped = true; return bWas; }
bool ACtGameMode::PlayedToday() const { const int64 Day = Today(); for (const FCtScore& S : Store->Scores) if (S.Daily == Day) return true; return false; }
void ACtGameMode::SaveGame()
{
	if (!Store) return;
	if (bLoaded) Store->Rules = UTF8_TO_TCHAR(Rules.Save().c_str());
	Store->Hour = Sky ? Sky->Hour : 16.8f; UGameplayStatics::SaveGameToSlot(Store, SaveName, 0);
}
TArray<FCtLine> ACtGameMode::Headlines() const
{
	TArray<FCtLine> L; const auto Add = [&L](const FString& T, int32 Tone) { FCtLine X; X.Text = T; X.Tone = Tone; L.Add(X); };
	for (const Ct::News& N : Rules.Items) Add(UTF8_TO_TCHAR(N.Text.c_str()), N.Dir > 0 ? -1 : 1);
	for (const Ct::Tip& T : Rules.Tips) if (T.Day == Rules.Day && T.At != Rules.At) Add(FString(TEXT("Your tip is for today: ")) + UTF8_TO_TCHAR(Rules.TipText(T).c_str()), T.Dir > 0 ? -1 : 1);
	if (Rules.Classic) return L;
	for (const Ct::News& N : Rules.StockNews()) if (N.Good < 0 ? !Rules.Port.Empty() : Rules.Port.Has(N.Good)) Add(FString(TEXT("Stocks: ")) + UTF8_TO_TCHAR(N.Text.c_str()), N.Dir);
	for (int32 C = 0; C < 3; C++) if (const int32 D = Rules.RaidedFor(C, Rules.Day)) Add(FString(UTF8_TO_TCHAR(Ct::Crews[C].Name)) + (D > 1 ? FString::Printf(TEXT(" raided. Their goods cost more for %d days."), D) : FString(TEXT(" raided. Their goods cost more, last day."))), -1);
	if (Rules.Batch.On && Rules.Day >= Rules.Batch.Ready) Add(TEXT("Your batch is ready in Long Beach."), 1);
	return L;
}

/* ---------- sound ---------- */
USoundBase* ACtGameMode::Sound(const FString& Name)
{
	if (const TObjectPtr<USoundBase>* S = Sounds.Find(Name)) return *S;
	USoundBase* S = LoadObject<USoundBase>(nullptr, *(TEXT("/Game/City/Sounds/S_") + Name)); Sounds.Add(Name, S); return S;
}
void ACtGameMode::Play(const TCHAR* Name, const FVector* At, float Volume, float Pitch)
{
	USoundBase* S = SoundOn() ? Sound(Name) : nullptr; if (!S) return;
	if (At) UGameplayStatics::PlaySoundAtLocation(this, S, *At, FRotator::ZeroRotator, Volume * Loud(), Pitch, 0, Falloff); else UGameplayStatics::PlaySound2D(this, S, Volume * Loud(), Pitch);
}
void ACtGameMode::ToggleSound() { Store->bSound = !Store->bSound; SaveGame(); Play(TEXT("tap")); }
void ACtGameMode::Ambience(float Dt)
{
	const APawn* P = UGameplayStatics::GetPlayerPawn(this, 0); if (!P || !City) return;
	const auto Loop = [this](TObjectPtr<UAudioComponent>& C, const TCHAR* Name) { if (!C) if (USoundBase* S = Sound(Name)) C = UGameplayStatics::SpawnSound2D(this, S, 0.01f, 1, 0, nullptr, false, false); };
	Loop(Streets, TEXT("city")); Loop(Waves, TEXT("waves")); Loop(Crickets, TEXT("night"));
	const float On = Loud(), Night = Sky->Night(); const FVector At = P->GetActorLocation();
	const float Shore = City->HasBeach() ? FMath::GetMappedRangeValueClamped(FVector2D(-32000, -14000), FVector2D(1, 0), At.X) : City->Place == 7 ? FMath::GetMappedRangeValueClamped(FVector2D(12000, 27500), FVector2D(0, 0.7f), At.Y) : 0;
	if (Streets) Streets->SetVolumeMultiplier(FMath::Max(0.001f, On * (City->Place == 2 ? 0.12f : 0.4f) * (1 - Shore * 0.6f) * (1 - Night * 0.35f)));
	if (Waves) Waves->SetVolumeMultiplier(FMath::Max(0.001f, On * Shore * 0.7f));
	if (Crickets) Crickets->SetVolumeMultiplier(FMath::Max(0.001f, On * Night * (City->Place == 2 ? 0.4f : 0.1f)));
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
	if (P && P->GetVelocity().Size() < 120 && Stars() < 3 && !Safe()) Arrest += Dt * 2; // Tick takes one back
	if (Arrest > 1.6f) EndScene(true);
}
bool ACtGameMode::Safe() const { const ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0)); return Riding > 0 || (C && C->bMenu); }
void ACtGameMode::HurtPlayer(float Damage)
{
	if (bEnding || Safe()) return;
	Rules.Health = FMath::Max(0, Rules.Health - FMath::RoundToInt32(Damage));
	Play(TEXT("hurt"), nullptr, 0.6f);
	if (Rules.Health <= 0) EndScene(false);
}
void ACtGameMode::EndScene(bool bBusted)
{
	if (bEnding) return;
	bEnding = true; Play(TEXT("bad")); Banner = bBusted ? TEXT("BUSTED") : TEXT("WASTED"); BannerFor = 4; Arrest = 0;
	if (ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0))) { C->CloseAll(); C->bFrozen = true; }
}
void ACtGameMode::GoTo(const TCHAR* Spot)
{
	ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0));
	const FCtSpot* S = City->Spot(Spot); if (!S) S = City->Spot(TEXT("start"));
	if (!C || !S) return;
	C->LeaveCar(true);
	if (APawn* P = C->GetPawn()) P->SetActorLocation(S->At + FVector(FString(Spot) == TEXT("start") ? 0 : 150, 0, 110), false, nullptr, ETeleportType::TeleportPhysics);
	C->bFrozen = false;
}

/** Rolls in under the freeway sign in the car that left the last place. */
void ACtGameMode::ArriveByRoad()
{
	bArriving = false;
	ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0));
	if (!C || City->Exits.IsEmpty()) return;
	const FCtExit& E = City->Exits[FMath::RandRange(0, City->Exits.Num() - 1)];
	const FVector In = E.Out * -1.0, Right(-In.Y, In.X, 0); const float Yaw = (float)In.Rotation().Yaw; // the inner end, on the right-hand side of the road
	const FVector At = E.At + In * 1800 + Right * 340;
	if (APawn* P = C->GetPawn()) P->SetActorLocationAndRotation(At + FVector(0, 0, 110) + Right * (RoadCar.Len() ? 300 : 0), FRotator(0, Yaw, 0), false, nullptr, ETeleportType::TeleportPhysics);
	if (RoadCar.Len()) if (ACtCar* Car = SpawnCar(RoadCar, RoadPaint, FTransform(FRotator(0, Yaw, 0), At + FVector(0, 0, 12)), (uint8)ECtDriver::Empty)) { Car->Health = RoadHealth; C->Board(Car); }
	C->SetControlRotation(FRotator(-9, Yaw, 0));
}
static bool OutOfSight(const UWorld* World, const FVector& At, float Near, float Always);
/** A bit of pavement the player is not looking at, with nothing between it and them if possible. */
bool ACtGameMode::HiddenPlace(FVector& At, float Most)
{
	const APawn* P = UGameplayStatics::GetPlayerPawn(this, 0); const FVector Me = P->GetActorLocation(); double Best = 1e12;
	for (int32 Try = 0; Try < 90; Try++)
	{
		const int32 I = FMath::RandRange(1, City->Grid.NX - 2), J = FMath::RandRange(1, City->Grid.NY - 2), K = FMath::RandRange(0, 3);
		const FVector X = FMath::Lerp(ACtNpc::CornerOf(City, I, J, K), ACtNpc::CornerOf(City, I, J, (K + 1) % 4), FMath::FRand()); const double D = FVector::Dist2D(X, Me);
		if (D < 1400 || D > 14000 || !OutOfSight(GetWorld(), X, 1400, Most)) continue;
		FHitResult H; const bool bWall = GetWorld()->LineTraceSingleByChannel(H, FVector(X.X, X.Y, Me.Z + 40), Me + FVector(0, 0, 40), ECC_WorldStatic, FCollisionQueryParams(SCENE_QUERY_STAT(CtCall), false, P));
		const double Cost = D + (bWall ? 6000 : 0); if (Cost < Best) { Best = Cost; At = X; }
	}
	return Best < 1e11;
}
bool ACtGameMode::CallDealer()
{
	if (!UGameplayStatics::GetPlayerPawn(this, 0) || Stars() > 0) return false;
	if (IsValid(Dealer) && !Dealer->IsDead()) { DealerFor = 150; return true; }
	FVector At; if (!HiddenPlace(At, 7000)) return false;
	FActorSpawnParameters S; S.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AdjustIfPossibleButAlwaysSpawn;
	ACtNpc* N = GetWorld()->SpawnActor<ACtNpc>(At, FRotator(0, 0, 0), S); if (!N) return false;
	N->Setup(City, false, true); N->bComing = true; Dealer = N; DealerFor = 150; DealerLost = 0; return true;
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
	if (Riding > 0)
	{
		if (!bMoved && Riding < 1.f) { bMoved = true; if (City->Place != Rules.At) LoadPlace(Rules.At); else GoTo(TEXT("start")); if (bArriving) ArriveByRoad(); }
		Riding -= FMath::Min(Dt, 0.05f); // the frame that builds the city is a long one
		ACtController* C = Cast<ACtController>(UGameplayStatics::GetPlayerController(this, 0));
		if (C) C->bFrozen = Riding > 0;
		if (Riding <= 0 && C) { Arrived(); C->Flow(); }
	}
	if (IsValid(Dealer) && !Safe() && ((DealerFor -= Dt) < 0 || Stars() > 0 || Dealer->IsDead() || Dealer->IsAfraid()))
	{	// done waiting, or there is trouble: back to being a face in the crowd
		Dealer->bComing = Dealer->bStill = false; Walkers.Add(Dealer); Dealer = nullptr;
	}
	else if (IsValid(Dealer) && !Safe())
	{	// stuck behind a building for too long: comes round another way
		const FVector Me = UGameplayStatics::GetPlayerPawn(this, 0)->GetActorLocation(); FVector At;
		DealerLost = FVector::Dist2D(Dealer->GetActorLocation(), Me) > 900 ? DealerLost + Dt : 0;
		if (DealerLost > 14 && OutOfSight(GetWorld(), Dealer->GetActorLocation(), 900, 7000) && HiddenPlace(At, 4000)) { DealerLost = 0; Dealer->SetActorLocation(At, false, nullptr, ETeleportType::TeleportPhysics); }
	}
	Ambience(Dt); NewsFor -= Dt;
	for (int32 I = Pops.Num() - 1; I >= 0; I--) if ((Pops[I].Age += Dt) > (Pops[I].bBig ? 3.2f : 2.4f)) Pops.RemoveAt(I);
	if (bWay && FVector::Dist2D(UGameplayStatics::GetPlayerPawn(this, 0)->GetActorLocation(), Way) < 700) bWay = false;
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
	if (Wanted > 0 && LastSeen > 10 && !Safe()) Wanted = FMath::Max(0.f, Wanted - Dt * 0.22f);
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
	for (int32 Try = 0; Try < 12 && Count < 24; Try++)
	{
		const int32 I = FMath::RandRange(0, G.CrossX() - 1), J = FMath::RandRange(0, G.CrossY() - 1), D = FMath::RandRange(0, 3), L = FMath::RandRange(0, 1);
		if (!G.Inside(I + G.StepX(D), J + G.StepY(D))) continue;
		const Ct::Vec A = G.ExitPoint(I, J, D, L), B = G.StopPoint(I + G.StepX(D), J + G.StepY(D), D, L), P = A + (B - A) * FMath::FRandRange(0.f, 0.6f);
		const FVector At(P.X, P.Y, 12); const float Gap = FVector::Dist2D(At, Me);
		if (Gap < 4500 || Gap > 21000 || !OutOfSight(GetWorld(), At, 4500, 13000)) continue;
		bool bFree = true; for (ACtCar* C : Cars) if (IsValid(C) && FVector::Dist2D(C->GetActorLocation(), At) < 900) { bFree = false; break; }
		if (!bFree) continue;
		static const FLinearColor Paints[] = {FLinearColor(0.8f, 0.8f, 0.78f), FLinearColor(0.02f, 0.02f, 0.025f), FLinearColor(0.32f, 0.33f, 0.35f), FLinearColor(0.42f, 0.02f, 0.02f), FLinearColor(0.03f, 0.07f, 0.22f), FLinearColor(0.1f, 0.13f, 0.11f)};
		const Ct::Vec W = Ct::Grid::Dir(D);
		if (ACtCar* C = SpawnCar(ACtCar::Pick(FMath::FRand(), false), Paints[FMath::RandRange(0, 5)], FTransform(FRotator(0, FMath::RadiansToDegrees(FMath::Atan2(W.Y, W.X)), 0), At), (uint8)ECtDriver::Traffic)) { C->SetRoute(I, J, D, L); C->Body->SetPhysicsLinearVelocity(FVector(W.X, W.Y, 0) * 800); Count++; }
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
	const int32 Most = bNight ? 18 : 32;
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
		if (ACtCar* C = SpawnCar(ACtCar::Cop(), FLinearColor(0.015f, 0.017f, 0.02f), FTransform(FRotator(0, FMath::RadiansToDegrees(FMath::Atan2(W.Y, W.X)), 0), At), (uint8)ECtDriver::Police)) { C->SetRoute(I, J, D, 0); Count++; }
		break;
	}
}
