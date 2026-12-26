#define private public
#define protected public
#include "CtController.h"
#include "CtGameMode.h"
#include "CtCity.h"
#include "CtHUD.h"
#include "CtSky.h"
#include "CtCar.h"
#include "CtCharacter.h"
#include "CtNpc.h"
#undef private
#undef protected
const FVector FVector::ZeroVector; AGameModeBase* TheMode; APlayerController* TheC; std::string Pressed; FVector2D Mouse; FILE* Out; static UWorld W0; UWorld* AActor::GetWorld() const { return &W0; }
#include "adv.h"
void ACtCity::Tick(float) {} ACtCity::ACtCity() {} void ACtNpc::Tick(float) {} void ACtSky::Tick(float) {} void ACtSky::BeginPlay() {} ACtSky::ACtSky() {} float ACtSky::Night() const { return 0; } ACtGameMode::ACtGameMode() {} void ACtGameMode::StartPlay() {} void ACtGameMode::RestartPlayer(AController*) {}
void ACtGameMode::Tick(float Dt) { if (Riding > 0) { Riding = 0; Arrived(); ((ACtController*)TheC)->bFrozen = false; ((ACtController*)TheC)->Flow(); } }
static std::map<std::string, int> Heard; void ACtGameMode::Play(const TCHAR* N, const FVector*, float, float) { Heard[N]++; } void ACtGameMode::ToggleSound() { Store->bSound = !Store->bSound; } void ACtGameMode::Say(const FString& T, float S) { Message = T; MessageFor = S; }
static FCtSpot Cur; const FCtSpot* ACtCity::SpotNear(const FVector&, float) const { return &Cur; }
void ACtCharacter::Tick(float) {} void ACtCar::Tick(float) {} float ACtCar::Speed() const { return 0; }
ACtCharacter::ACtCharacter() {} void ACtCharacter::BeginPlay() {} ACtNpc::ACtNpc() {} void ACtController::LeaveCar(bool) {} bool ACtController::InCar() const { return false; } ACtGameMode* ACtController::Mode() const { return (ACtGameMode*)TheMode; } void ACtController::BeginPlay() {} void ACtController::PlayerTick(float) {}
APawn* UGameplayStatics::GetPlayerPawn(const UObject*, int32) { return ((APlayerController*)TheC)->GetPawn(); } bool ACtGameMode::CallDealer() { return rand() % 2; }
#include "runs.inc"
int main(int argc, char** argv)
{
	srand(atoi(argv[1])); const int Steps = atoi(argv[2]); const char* Dir = argc > 3 ? argv[3] : nullptr; ACtGameMode M; ACtController C; ACtHUD H; UCanvas Can; struct Me : APawn {} Body; ACtCity City; ACtSky Sky; for (const char* X : {"metro", "dealer", "shark", "crew", "gym"}) { FCtSpot Q; Q.Kind = X; Q.Name = FString("Some ") + X; Q.At = FVector(rand() % 20000, rand() % 20000, 0); City.Spots.Add(Q); } UCtSave Save;
	TheMode = &M; TheC = &C; C.Pw = &Body; H.Canvas = &Can; H.PlayerOwner = &C; H.K = 1; M.City = &City; M.Sky = &Sky; M.Store = &Save; C.OpenTitle();
	std::map<std::string, int> Seen; std::set<std::string> Labels; int Stuck = 0, Ends = 0; long Rows = 0; const char* Kinds[] = {"dealer", "dealer", "metro", "metro", "crew", "shark", "bank", "stash", "pub", "guns", "doctor", "gym", "courts", "track", "college", "office", "burgers", "casino", "homes", "kitchen", "alley", "lab", "bags", "shop"};
	auto Shot = [&](const std::string& Name) { if (!Dir) return; Out = fopen((std::string(Dir) + "/" + Name + ".txt").c_str(), "w"); H.DrawHUD(); fclose(Out); Out = nullptr; };
	static const std::set<std::string> Allowed; int Cap = 0;
	for (int T = 0; T < Steps; T++)
	{
		if (M.RideLeft() > 0) { static int R; if (R++ < 2) Shot("ride" + std::to_string(R)); M.Tick(0.1f); static int Nw; if (!C.bMenu && M.Headlines().Num() > 1 && Nw++ < 2) Shot("news" + std::to_string(Nw)); continue; }
		if (rand() % 400 == 0 && !M.Rules.Over.On && !C.bTitle) M.Rules.Cash += 60000; // see the expensive things too
		if (!C.bMenu)
		{
			if (C.Held) { printf("STILL PAUSED\n"); return 1; }
			const int P = rand() % 12; if (P == 0) { C.Show([&C]() { C.PagePause(); }); C.SetPause(true); } else if (P == 2 || P == 3) C.OpenPhone(); else if (P == 4) C.Show([&C]() { C.PageMetro(true); }); else if (P == 1) { ACtNpc N; C.Talk(&N); C.Friend = nullptr; } else { do Cur.Kind = Kinds[rand() % 24]; while (!(Cur.Kind == "dealer" || Cur.Kind == "metro" || M.Rules.Has(*Cur.Kind)) && rand() % 50); C.Use(); }
			continue;
		}
		if (C.Page.Rows.IsEmpty()) { printf("EMPTY PAGE %s\n", *C.Page.Title); return 1; }
		bool Any = false; for (const FCtRow& R : C.Page.Rows) { Any |= !R.bText && R.bOn; Labels.insert(R.Label.S); for (const FString* X : {&R.Label, &R.Value, &R.Note}) if (X->S.find("$n") != std::string::npos || X->S.find("nan") != std::string::npos) printf("TEXT? %s\n", **X); }
		if (!Any && !C.HasBack()) { printf("NO WAY OUT %s | %s\n", *C.Page.Title, *C.Page.Body); return 1; }
		if (C.Page.Rows[C.Pick].bText && Any) { printf("PICK ON TEXT %s\n", *C.Page.Title); return 1; }
		std::string Key = C.Page.Title.S.substr(0, 14); if (!Seen[Key]++ ) { std::string F = Key; for (char& X : F) if (!isalnum(X)) X = '_'; Shot(F); } if (M.Rules.Over.On && !C.bTitle) Ends += Seen["end" + std::to_string(M.Rules.Seed)]++ == 0;
		Rows += C.Page.Rows.Num(); static const char* Keys[] = {"Enter", "Enter", "Enter", "Enter", "S", "S", "S", "W", "A", "D", "D", "Q", "Q", "X", "Five", "BackSpace", "Escape", "Tab", "T", "LeftMouseButton", "LeftMouseButton", "LeftMouseButton", "LeftMouseButton", "LeftMouseButton", "LeftMouseButton"}; Pressed = Keys[rand() % 25];
		if (Pressed == "LeftMouseButton")
		{	// moves to one of the things that can be pressed, or anywhere, and clicks it
			C.Pointer(); static FILE* Nul = fopen("/dev/null", "w"); Out = Nul; H.DrawHUD(); Out = nullptr; static long Clicks; if (C.Areas.Num() && rand() % 8) { Clicks++; const FCtArea& A = C.Areas[rand() % C.Areas.Num()]; Mouse = (A.Box.Min + A.Box.Max) * 0.5; if (C.Under() != A.Id) { printf("AREAS OVERLAP %d %d\n", C.Under(), A.Id); return 1; } } else Mouse = FVector2D(rand() % 1920, rand() % 1080);
			std::string Keep = Pressed; Pressed.clear(); C.MenuKeys(0.016f); Pressed = Keep; if (C.bTitle && C.Page.Rows[C.Pick].Label == "Quit") { Pressed.clear(); continue; }
		}
		if (C.bTitle && C.Page.Title == "CROSSTOWN" && Pressed == "Enter" && C.Page.Rows[C.Pick].Label == "Quit") continue; const int Was = C.Pick; C.MenuKeys(0.016f); Pressed.clear(); C.MenuKeys(0.016f); (void)Was;
		const auto& R = M.Rules; if (R.Cash < 0 || R.Bank < 0 || R.Debt < 0 || R.Health > R.MaxHp() || R.Used() < 0) { printf("BAD STATE cash %lld debt %lld health %d\n", (long long)R.Cash, (long long)R.Debt, R.Health); return 1; }
	}
	int Pages = 0; for (auto& X : Seen) Pages += X.first.compare(0, 3, "end") != 0; printf("ok: %d kinds of page, %d kinds of row, %ld rows, %d scores kept, sounds:", Pages, (int)Labels.size(), Rows, Save.Scores.Num()); for (auto& X : Heard) printf(" %s", X.first.c_str()); printf("\n");
}
