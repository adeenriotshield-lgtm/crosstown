// Every menu and screen of the original game: trading, services, crews, the lab, stocks, conversations, police, title and ending.
#include "CtController.h"
#include "CtCar.h"
#include "CtCity.h"
#include "CtGameMode.h"
#include "CtNpc.h"
#include "Engine/World.h"
#include "GameFramework/GameUserSettings.h"
#include "InputCoreTypes.h"
#include "Kismet/KismetSystemLibrary.h"

using namespace Ct;
#define F_(Format, ...) FString::Printf(TEXT(Format), __VA_ARGS__)
static FString U(const std::string& S) { return FString(UTF8_TO_TCHAR(S.c_str())); }
static FString Money(int64 N) { return (N < 0 ? TEXT("-$") : TEXT("$")) + FText::AsNumber(FMath::Abs(N)).ToString(); }
static FString Count(int64 N) { return FText::AsNumber(N).ToString(); }
static FString Percent(double X) { return FString::FromInt(FMath::RoundToInt32(X * 100)) + TEXT("%"); }
static FString Signed(int32 N) { return (N > 0 ? TEXT("+") : TEXT("")) + FString::FromInt(N); }
static FString Decimal(double X) { FString S = F_("%.1f", X); return S.EndsWith(TEXT(".0")) ? S.Left(S.Len() - 2) : S; }
static FString Days(int32 N) { return FString::FromInt(N) + (N == 1 ? TEXT(" day") : TEXT(" days")); }
static FLinearColor Hex(uint32 C) { return FLinearColor(FColor((C >> 16) & 255, (C >> 8) & 255, C & 255)); }
static FLinearColor PlaceColor(int32 I) { static const uint32 C[] = {0xb32020, 0x8f2a6b, 0x277a43, 0x1b52a4, 0xc04a0a, 0x73309b, 0x0d7677, 0x4d5768}; return Hex(C[I & 7]); }
static FString CrewGoods(int32 C) { FString S; for (int32 G = C; G < 12; G += 3) { const FString N = U(Low(Goods[G].Name)); S += G == C ? N : (G + 3 < 12 ? TEXT(", ") : TEXT(" and ")) + N; } return S.Left(1).ToUpper() + S.RightChop(1); }
static FString ShopName(int32 At) { return At == 2 ? TEXT("Garden center") : At == 3 ? TEXT("Corner store") : TEXT("Pharmacy"); }
static FString ServiceName(const std::string& K, int32 At)
{
	static const std::map<std::string, const TCHAR*> N = {{"shark", TEXT("Loan shark")}, {"bank", TEXT("Bank")}, {"stash", TEXT("Stash")}, {"pub", TEXT("Pub")}, {"guns", TEXT("Gun shop")}, {"doctor", TEXT("Doctor")}, {"gym", TEXT("Gym")}, {"courts", TEXT("Handball courts")}, {"track", TEXT("Hiking trail")}, {"college", TEXT("College")}, {"office", TEXT("Office job")}, {"burgers", TEXT("Burger stand")}, {"casino", TEXT("Casino")}, {"homes", TEXT("Apartments")}, {"kitchen", TEXT("Soup kitchen")}, {"alley", TEXT("Dark alley")}, {"lab", TEXT("Lab")}, {"bags", TEXT("Luggage shop")}};
	const auto I = N.find(K); return K == "shop" ? ShopName(At) : I == N.end() ? U(K) : FString(I->second);
}
static FString SkillText(const State& R, int32 K)
{
	const int32 L = R.Lv[K];
	switch (K)
	{
	case Str: return F_("%d more pockets, harder punches", L * 3) + (L ? F_(", %d%% chance to beat a mugger", L * 8) : FString());
	case Tough: return F_("%d full health", 100 + L * 10);
	case Agi: return F_("%d%% chance to outrun police with no bags, harder to hit, faster on foot", 60 + L * 3);
	case Smarts: return F_("Debt grows %s%% a day, better office jobs", *Decimal(10 - L * 0.4));
	default: return F_("Sell for %s%% more, runners cost %d%% less", *Decimal(L * 1.5), L * 4);
	}
}
static Action Make(const char* T, int32 I = 0, int64 N = 0) { Action A; A.T = T; A.I = I; A.N = N; return A; }
static Action MakeGood(const char* T, int32 G, int64 N) { Action A; A.T = T; A.G = G; A.N = N; return A; }

/* ---------- the menu machine ---------- */
void ACtController::Begin(const FString& Title, const FString& Body)
{
	Page = FCtPage(); Page.Title = Title; Page.Body = Body; Page.Color = PlaceColor(Mode()->Rules.At); Most = 0; Unit = 1;
}
FCtRow& ACtController::Row(const FString& Label, const FString& Value, TFunction<void()> Go, bool bOn, const FString& Note)
{
	FCtRow R; R.Label = Label; R.Value = Value; R.Go = MoveTemp(Go); R.bOn = bOn; R.Note = Note; Page.Rows.Add(R); return Page.Rows[Page.Rows.Num() - 1];
}
FCtRow& ACtController::Info(const FString& Label, const FString& Value) { FCtRow& R = Row(Label, Value, nullptr); R.bText = true; return R; }
FCtRow& ACtController::AmountRow(const FString& Label, int64 InMost, bool bMoney, TFunction<void(int64)> Go)
{
	Most = FMath::Max<int64>(0, InMost); Unit = bMoney ? 100 : 1; Amount = FMath::Clamp<int64>(Amount, FMath::Min<int64>(1, Most), Most);
	const int64 N = Amount; FCtRow& R = Row(Label, F_("<  %s  >", *(bMoney ? Money(N) : Count(N))), [Go, N]() { Go(N); }, N > 0); R.bAmount = true; return R;
}
void ACtController::Show(TFunction<void()> Draw) { FLayer L; L.Draw = MoveTemp(Draw); if (Open.Num()) Open[Open.Num() - 1].Pick = Pick; Open.Add(L); Amount = MAX_int64; Result.Reset(); Pick = 0; Flow(); Mode()->Play(TEXT("tap")); }
void ACtController::Back()
{
	Mode()->Play(TEXT("tap")); Result.Reset(); Amount = MAX_int64;
	if (Open.Num() > 1) { Open.RemoveAt(Open.Num() - 1); Pick = Open[Open.Num() - 1].Pick; Flow(); } else CloseMenu();
}
void ACtController::CloseMenu() { CloseAll(); if (ACtGameMode* M = Mode()) M->SaveGame(); }
void ACtController::CloseAll() { SetPause(false); if (IsValid(Friend)) Friend->Listen(1.5f); Friend = nullptr; bMenu = bTitle = bPhone = false; Open.Reset(); Page = FCtPage(); Pick = 0; }
void ACtController::Redraw()
{
	const State& R = Mode()->Rules; const bool bWas = Page.bForced && !Page.bFull; const FString Was = Page.Title + Page.Body;
	if (!bTitle)
	{
		if (R.Over.On) PageEnd(); else if (R.Fight.On) PageFight(); else if (!R.Q.empty()) PageEvent();
		else if (Open.Num()) { const TFunction<void()> D = Open[Open.Num() - 1].Draw; D(); }
		else { CloseMenu(); return; }
	}
	else { const TFunction<void()> D = Open[Open.Num() - 1].Draw; D(); }
	if (Page.bForced && !Page.bFull && !R.Fight.On && (!bWas || Was != Page.Title + Page.Body)) Pick = 0;
	Page.bPhone = bPhone && !bTitle && !Page.bForced && Open.Num() > 0; bMenu = true; Prompt.Reset();
	Pick = FMath::Clamp(Pick, 0, FMath::Max(0, Page.Rows.Num() - 1));
	for (int32 K = 0; K < Page.Rows.Num() && Page.Rows[Pick].bText; K++) Pick = (Pick + 1) % Page.Rows.Num();
	if (ACtCar* C = Cast<ACtCar>(GetPawn())) { C->Throttle = 0; C->bHandbrake = true; }
}
void ACtController::Flow()
{
	const bool bForced = Page.bForced; Redraw();
	if (bForced && !Page.bForced && Open.Num()) { Pick = Open[Open.Num() - 1].Pick; Redraw(); }
}
bool ACtController::Do(const Action& A, const TCHAR* Sound)
{
	ACtGameMode* M = Mode(); const bool bWas = M->Rules.Over.On, bSold = A.T == "sell"; const int64 Record = M->Rules.Best, Gain = bSold ? (int64)std::floor((M->Rules.SellPrice(A.G) - M->Rules.Cost.Get(A.G)) * A.N + 0.5) : 0;
	if (!M->Rules.Act(A)) { M->Play(TEXT("bad")); return false; }
	if (bSold) M->Sold(Gain, M->Rules.Best > Record && Record > 0);
	if (Open.Num() && !Page.bForced) Open[Open.Num() - 1].Pick = Pick;
	Result = U(M->Rules.Last.Note);
	if (M->Rules.Over.On && !bWas) { Open.Reset(); M->Finished(); } else M->Play(Sound, nullptr, 1, bSold ? 1 + 0.06f * FMath::Min(M->Streak, 8) : 1.f); // a run of good sales rings higher and higher
	M->SaveGame(); return true;
}
void ACtController::Pointer()
{
	if (bPointer == bMenu) return;
	bPointer = bMenu; bShowMouseCursor = bMenu; Areas.Reset(); MouseWas = FVector2D(-1, -1);
	if (bMenu)
	{
		FInputModeGameAndUI Both; Both.SetHideCursorDuringCapture(false); Both.SetLockMouseToViewportBehavior(EMouseLockMode::LockInFullscreen); SetInputMode(Both);
		int32 W = 0, H = 0; GetViewportSize(W, H); SetMouseLocation(W / 2, H / 2);
	}
	else SetInputMode(FInputModeGameOnly());
}
int32 ACtController::Under() const
{
	float X = 0, Y = 0; if (!GetMousePosition(X, Y)) return FCtArea::None;
	for (int32 I = Areas.Num() - 1; I >= 0; I--) if (Areas[I].Box.IsInside(FVector2D(X, Y))) return Areas[I].Id;
	return FCtArea::None;
}
void ACtController::MenuKeys(float Dt)
{
	// the mouse: whatever it moves over is picked, a click chooses it
	const int32 On = Under(); const bool bClick = WasInputKeyJustPressed(EKeys::LeftMouseButton); float MX = 0, MY = 0; GetMousePosition(MX, MY);
	if (On == FCtArea::Close && bClick) { Back(); return; }
	if (!MouseWas.Equals(FVector2D(MX, MY), 1.0) || bClick)
	{
		const bool bFirst = MouseWas.X < 0; MouseWas = FVector2D(MX, MY);
		if (!bFirst && Page.Rows.IsValidIndex(On) && !Page.Rows[On].bText && On != Pick) { Pick = On; TypeTimer = 0; Redraw(); if (!bClick || !Page.Rows.IsValidIndex(Pick)) return; }
	}
	if (On <= FCtArea::Less && On >= FCtArea::All && Page.Rows.IsValidIndex(Pick))
	{
		const FCtRow B = Page.Rows[Pick]; const int32 Way = On == FCtArea::Less ? -1 : 1;
		if (On == FCtArea::All) { if (bClick) { Amount = Most; Redraw(); } if (bClick) return; }
		else if (B.Change) { if (bClick) { B.Change(Way); Mode()->Play(TEXT("tap")); Redraw(); return; } }
		else if (IsInputKeyDown(EKeys::LeftMouseButton))
		{	// holding the button runs faster and faster
			if (!bClick && (PressTimer += Dt) < 0.35f) return;
			if (bClick) { PressTimer = 0; Pressed = 0; } else { PressTimer -= 0.05f; Pressed++; }
			const int64 By = Pressed < 12 ? Unit : FMath::Max(Unit, Most / (Pressed < 40 ? 200 : 50) / Unit * Unit); Amount = FMath::Clamp<int64>(Amount + Way * By, FMath::Min<int64>(1, Most), Most); Redraw(); return;
		}
	}
	if (Page.Rows.IsEmpty()) { if (HasBack()) Back(); return; }
	if (Page.bPhone && Hit(EKeys::T, EKeys::T)) { CloseMenu(); return; }
	const int32 N = Page.Rows.Num(); int32 Step = 0; ACtGameMode* M = Mode();
	if (Hit(EKeys::Up, EKeys::Gamepad_DPad_Up) || WasInputKeyJustPressed(EKeys::W) || WasInputKeyJustPressed(EKeys::MouseScrollUp)) Step = N - 1;
	if (Hit(EKeys::Down, EKeys::Gamepad_DPad_Down) || WasInputKeyJustPressed(EKeys::S) || WasInputKeyJustPressed(EKeys::MouseScrollDown)) Step = 1;
	if (Step) { int32 To = Pick; for (int32 K = 0; K < N; K++) { To = (To + Step) % N; if (!Page.Rows[To].bText) { Pick = To; break; } } TypeTimer = 0; Redraw(); return; }
	// holding a direction runs down the list
	const bool bUp = IsInputKeyDown(EKeys::W) || IsInputKeyDown(EKeys::Up) || IsInputKeyDown(EKeys::Gamepad_DPad_Up), bDown = IsInputKeyDown(EKeys::S) || IsInputKeyDown(EKeys::Down) || IsInputKeyDown(EKeys::Gamepad_DPad_Down);
	if (bUp == bDown) MoveTimer = 0; else if ((MoveTimer += Dt) > 0.4f) { MoveTimer -= 0.08f; for (int32 K = 0, To = Pick; K < N; K++) { To = (To + (bUp ? N - 1 : 1)) % N; if (!Page.Rows[To].bText) { Pick = To; break; } } TypeTimer = 0; Redraw(); return; }
	const FCtRow R = Page.Rows[Pick]; TypeTimer -= Dt;
	if (R.Quick && Hit(EKeys::Q, EKeys::Gamepad_FaceButton_Left)) { R.Quick(); return; }
	if (Page.All && Hit(EKeys::X, EKeys::Gamepad_FaceButton_Top)) { const TFunction<void()> All = Page.All; All(); return; }
	if (R.bAmount)
	{
		static const FKey Digits[] = {EKeys::Zero, EKeys::One, EKeys::Two, EKeys::Three, EKeys::Four, EKeys::Five, EKeys::Six, EKeys::Seven, EKeys::Eight, EKeys::Nine};
		static const FKey Pad[] = {EKeys::NumPadZero, EKeys::NumPadOne, EKeys::NumPadTwo, EKeys::NumPadThree, EKeys::NumPadFour, EKeys::NumPadFive, EKeys::NumPadSix, EKeys::NumPadSeven, EKeys::NumPadEight, EKeys::NumPadNine};
		for (int32 D = 0; D < 10; D++) if (Hit(Digits[D], Pad[D])) { Amount = FMath::Min<int64>(Most, (TypeTimer > 0 ? Amount * 10 : 0) + D); TypeTimer = 1.6f; Redraw(); return; }
		if (Hit(EKeys::Q, EKeys::Gamepad_FaceButton_Left)) { Amount = Amount == Most ? FMath::Max<int64>(1, Most / 2) : Most; Redraw(); return; }
	}
	const bool bL = IsInputKeyDown(EKeys::Left) || IsInputKeyDown(EKeys::A) || IsInputKeyDown(EKeys::Gamepad_DPad_Left), bR = IsInputKeyDown(EKeys::Right) || IsInputKeyDown(EKeys::D) || IsInputKeyDown(EKeys::Gamepad_DPad_Right);
	if (bL != bR)
	{
		const bool bFirst = HoldTimer == 0; HoldTimer += Dt;
		if (bFirst || HoldTimer > 0.35f)
		{
			if (!bFirst) HoldTimer -= 0.05f;
			HeldSteps = bFirst ? 0 : HeldSteps + 1;
			if (R.bAmount)
			{
				const int64 By = HeldSteps < 12 ? Unit : FMath::Max(Unit, Most / (HeldSteps < 40 ? 200 : 50) / Unit * Unit);
				Amount = FMath::Clamp<int64>(Amount + (bL ? -By : By), FMath::Min<int64>(1, Most), Most); Redraw(); return;
			}
			if (R.Change && bFirst) { R.Change(bL ? -1 : 1); M->Play(TEXT("tap")); Redraw(); return; }
		}
	}
	else { HoldTimer = 0; HeldSteps = 0; }
	if (Hit(EKeys::Enter, EKeys::Gamepad_FaceButton_Bottom) || WasInputKeyJustPressed(EKeys::E) || (bClick && On == Pick)) { if (R.bOn && R.Go) R.Go(); else M->Play(TEXT("bad")); return; }
	if (HasBack() && (Hit(EKeys::BackSpace, EKeys::Gamepad_FaceButton_Right) || Hit(EKeys::RightMouseButton, EKeys::P) || Hit(EKeys::Tab, EKeys::Escape) || WasInputKeyJustPressed(EKeys::Gamepad_Special_Right))) Back();
}

/* ---------- things that have to be answered ---------- */
void ACtController::PageEvent()
{
	const State& R = Mode()->Rules; const Event& E = R.Q.front();
	if (E.Kind == Event::Talk)
	{
		const Story& T = Stories()[E.Story]; const StoryNode& D = R.NodeOf(E); const FString N = Money(E.N);
		const auto Fill = [&N](const std::string& S) { return U(S).Replace(TEXT("$n"), *N); };
		Begin(UTF8_TO_TCHAR(People[T.Who].Name), Fill(D.Text)); Page.Face = Hex(People[T.Who].Color);
		if (!E.Said.empty()) Page.Body = TEXT("You: ") + Fill(E.Said) + TEXT("\n\n") + Page.Body;
		for (const std::string& S : E.Sum) Info(U(S)).Tone = 1;
		for (int32 I = 0; I < (int32)D.Choices.size(); I++)
		{
			const Choice& C = D.Choices[I]; const bool bOk = R.CanChoose(C, E.N); FString Sub;
			if (C.NeedSkill >= 0) Sub = F_("Needs %s %d", C.NeedSkill == 5 ? TEXT("karma") : UTF8_TO_TCHAR(Skills[C.NeedSkill].Name), C.Need);
			else if (C.Roll) Sub = Percent(R.Odds(C)) + TEXT(" chance") + (C.Skill >= 0 ? TEXT(", ") + FString(UTF8_TO_TCHAR(Skills[C.Skill].Name)) : FString());
			else if (!bOk) Sub = TEXT("You can't afford it");
			Row(Fill(C.Text), Sub, [this, I]() { Do(Make("answer", I)); Flow(); }, bOk);
		}
		if (D.Choices.empty()) Row(TEXT("Keep moving"), TEXT(""), [this]() { Do(Make("answer")); Flow(); });
	}
	else if (E.Kind == Event::Pick)
	{
		Begin(U(E.Title), TEXT("Pick a head start. You can train every skill later."));
		for (int32 I = 0; I < (int32)Starts.size(); I++) Row(UTF8_TO_TCHAR(Starts[I].Name), UTF8_TO_TCHAR(Starts[I].Text), [this, I]() { Do(Make("answer", I), TEXT("good")); if (!Mode()->HasPlayed()) Show([this]() { PageHow(); }); else Flow(); });
	}
	else
	{
		Begin(U(E.Title), U(E.Text)); if (E.Tone == "good") Page.Color = Hex(0x277a43); if (E.Tone == "plain" || E.Kind == Event::Ask) Page.Color = Hex(0x3a3a40);
		if (E.Kind == Event::Ask)
		{
			Row(U(E.Yes), TEXT(""), [this]() { Action A = Make("answer"); A.Yes = true; Do(A); Flow(); });
			Row(U(E.No), TEXT(""), [this]() { Do(Make("answer")); Flow(); });
		}
		else Row(TEXT("Keep moving"), TEXT(""), [this]() { Do(Make("answer")); Flow(); });
	}
	Page.bForced = true;
}
void ACtController::PageFight()
{
	const State& R = Mode()->Rules; const struct Fight& X = R.Fight; FString Log; for (const std::string& L : X.Log) Log += (Log.Len() ? TEXT("\n") : TEXT("")) + U(L);
	Begin(UTF8_TO_TCHAR(Cops[X.Lvl].Name), Log); Page.Color = Hex(0x14328c); Page.bForced = true;
	FCtRow& H = Info(TEXT("Your health") + (R.Crew ? F_(", %d %s with you", R.Crew, R.Crew > 1 ? TEXT("runners") : TEXT("runner")) : FString()), F_("%d of %d", R.Health, R.MaxHp())); H.Bar = (float)R.Health / R.MaxHp();
	FCtRow& C = Info(TEXT("Police still chasing"), FString::FromInt(X.Done == "won" ? 0 : X.Deputies + 1)); C.Bar = X.Done == "won" ? 0 : (X.Deputies + 1.f) / (X.Start + 1.f); C.Tone = -1;
	const auto Move = [this](int32 How) { return [this, How]() { Action A = Make("fight"); A.How = How; Do(A, How == Shoot ? (Mode()->Rules.GunCount() ? TEXT("shot") : TEXT("punch")) : TEXT("steps")); Flow(); }; };
	if (!X.Done.empty()) { Row(TEXT("Keep moving"), TEXT(""), Move(Leave)); return; }
	Row(TEXT("Run"), Percent(R.RunOdds()) + TEXT(" chance"), Move(Run));
	const bool bArmed = R.GunCount() > 0; Row(bArmed ? TEXT("Shoot") : R.Classic ? TEXT("No gun") : TEXT("Punch"), TEXT(""), Move(Shoot), bArmed || !R.Classic);
	if (!R.Classic && R.Carried()) Row(TEXT("Dump everything and walk"), TEXT(""), Move(Drop));
}
static void NetChart(FCtPage& P, const State& R) { for (int64 V : R.Hist) P.Chart.Add((float)V); P.ChartFrom = TEXT("Day 1"); P.ChartTo = F_("Day %d", R.Day); }
void ACtController::PageEnd()
{
	const State& R = Mode()->Rules; const int64 N = R.Over.Net;
	Begin(U(State::Rank(N)), U(R.Over.How) + (R.Over.Dead ? F_(" You made it to day %d.", R.Day) : FString()) + TEXT("\nNet worth by day, counting goods at what you paid:")); NetChart(Page, R); Page.bForced = true; Page.Color = R.Over.Dead ? Hex(0x8c1414) : Hex(0xb07a10);
	Info(TEXT("You finished with"), Money(N)).Tone = N >= 0 ? 1 : -1; Info(TEXT("Score, by the 1984 scale"), F_("%d of 100", State::Score(N)));
	if (const int32 P = Mode()->LastPlace) Info(TEXT("Your ranking for these rules"), FString::FromInt(P));
	if (const int64 Old = Mode()->OldBest) Info(N > Old ? TEXT("New record, better by") : TEXT("Short of your record by"), Money(FMath::Abs(N - Old))).Tone = N > Old ? 1 : 0;
	if (const int64 Next = ACtGameMode::NextRank(N)) Info(F_("To become %s", *U(State::Rank(Next)).ToLower()), Money(Next - N) + TEXT(" more"));
	Info(TEXT("Trades"), FString::FromInt(R.Trades)); if (R.StockProfit) Info(TEXT("Stock profit"), Money(R.StockProfit)); if (R.Best) Info(TEXT("Best sale"), Money(R.Best) + TEXT(", ") + U(R.BestText)); if (R.Wins) Info(TEXT("Shootouts won"), FString::FromInt(R.Wins)); if (!R.Classic) Info(TEXT("Karma"), U(R.KarmaName()) + TEXT(", ") + Signed(R.Karma));
	const int32 Same = R.Classic ? 2 : R.Days > 30 ? 1 : 0; Row(TEXT("Run it back"), Same == 2 ? TEXT("Classic '84") : Same ? TEXT("Long haul") : TEXT("Modern"), [this, Same]() { CloseAll(); Mode()->StartRun(Same); });
	Row(TEXT("Title screen"), TEXT(""), [this]() { OpenTitle(); });
}

/* ---------- title ---------- */
void ACtController::OpenTitle() { SetPause(false); bTitle = true; Open.Reset(); FLayer L; L.Draw = [this]() { PageTitle(); }; Open.Add(L); Pick = 0; Page = FCtPage(); Redraw(); }
void ACtController::PageTitle()
{
	ACtGameMode* M = Mode(); const State& R = M->Rules; const int64 Best = M->Best();
	Begin(TEXT("CROSSTOWN"), TEXT("Thirty days, $2,000 and a loan shark who can count. Buy low, ride the Metro, sell high.") + (Best ? F_(" Your best is %s.", *Money(Best)) : FString())); Page.bForced = Page.bFull = true; Page.Color = Hex(0xb32020);
	const auto New = [this](int32 Kind) { return [this, Kind]() { ACtGameMode* G = Mode(); if (!G->Rules.Over.On && G->Rules.Day > 1) Show([this, Kind]() { Begin(TEXT("Start over?"), F_("You are on day %d of another run. That run won't be scored.", Mode()->Rules.Day)); Page.bFull = true; Row(TEXT("Keep the old run"), TEXT(""), [this]() { Back(); }); Row(TEXT("Start a new one"), TEXT(""), [this, Kind]() { CloseAll(); Mode()->StartRun(Kind); }); }); else { CloseAll(); G->StartRun(Kind); } }; };
	if (M->bLoaded && !R.Over.On) Row(TEXT("Continue"), F_("Day %d of %d, %s", R.Day, R.Days, UTF8_TO_TCHAR(Places[R.At].Name)), [this]() { CloseAll(); Mode()->Arrived(); Flow(); });
	Row(TEXT("Modern"), TEXT("30 days"), New(0), true, TEXT("30 days, 12 goods, 8 stops. Crews, stocks, skills and a brand of your own."));
	Row(TEXT("Long haul"), TEXT("60 days"), New(1), true, TEXT("Modern rules over 60 days."));
	Row(TEXT("Classic '84"), TEXT("30 days"), New(2), true, TEXT("30 days, 6 goods, 6 stops. The old rules and the old odds."));
	Row(TEXT("Daily run"), M->PlayedToday() ? TEXT("Played today") : TEXT("New today"), New(3), true, TEXT("The daily run gives everyone the same city today."));
	Row(TEXT("High scores"), TEXT(""), [this]() { Show([this]() { PageScores(); Page.bFull = true; }); });
	Row(TEXT("How to play"), TEXT(""), [this]() { Show([this]() { PageHow(); Page.bFull = true; }); });
	Row(TEXT("Settings"), TEXT(""), [this]() { Show([this]() { PageSettings(); }); });
	Row(TEXT("Sound"), M->SoundOn() ? TEXT("On") : TEXT("Off"), [this]() { Mode()->ToggleSound(); Redraw(); });
	Row(TEXT("Quit"), TEXT(""), [this]() { UKismetSystemLibrary::QuitGame(this, this, EQuitPreference::Quit, false); });
}
void ACtController::PageScores()
{
	Begin(TEXT("High scores")); int32 K = 0;
	for (const FCtScore& S : Mode()->Scores()) if (K++ < 10) Info(F_("%d.  %s", K, *S.Rules) + (S.bDead ? F_(", died day %d", S.Day) : FString()), Money(S.Net));
	if (!K) Page.Body = TEXT("No finished runs yet.");
	Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
}
void ACtController::PageHow()
{
	Begin(TEXT("How to play"), TEXT("Move up and down to read about each part."));
	static const TCHAR* const H[][2] = {
		{TEXT("Buy low, ride, sell high"), TEXT("Every ride costs a day and every market is different. Everything you need is on the street by the Metro. Green rings are dealers, the red one is the Metro, amber ones are places you can use. Buy when a price is near the bottom of its usual range.")},
		{TEXT("Controls"), TEXT("WASD move, mouse look, mouse wheel zoom, Shift sprint, Space jump, C crouch, E use or talk, F get in or out of a car, 1 draw a gun, right mouse aim, left mouse attack, R reload, T phone, Esc pause and settings. In menus: W S to move, A D to change an amount, or type it, Enter to choose. At a dealer, Q buys or sells the lot and X sells everything that is up.")},
		{TEXT("Your phone"), TEXT("Press T. Dealers text you, and you can text back: ask for prices, get directions, or have one walk over and trade wherever you are.")},
		{TEXT("Drive out of town"), TEXT("Follow any road to the green freeway sign at the edge, drive under it, and pick the next neighborhood. It takes a day, like the Metro, but your car comes along.")},
		{TEXT("Smoke shops"), TEXT("Every neighborhood has one. Walk in and stand at a case to buy or sell what is in it.")},
		{TEXT("Pay the shark"), TEXT("You start with $2,000 and a debt that grows 10% a day. He, the bank and your stash are all in Boyle Heights.")},
		{TEXT("Get more pockets"), TEXT("The luggage shop in Hollywood sells five upgrades, up to 150 more. Runners and strength add more still. Big bags make you slower.")},
		{TEXT("Watch the news"), TEXT("Red means a price has gone through the roof. Green means it has crashed.")},
		{TEXT("Mind the heat"), TEXT("Big sales draw police, and so does trouble in the street. Lie low by staying put for a day. Runners and guns help; so does running.")},
		{TEXT("Build yourself up"), TEXT("You get energy each day to train, work or gamble. Strength, toughness, agility, smarts and charm each change how the game plays. A better apartment gives you more energy.")},
		{TEXT("Talk to people"), TEXT("Strangers stop you on the train, and once a day you can spend energy to talk to anybody in the street. Your skills change your odds, and some people come back days later.")},
		{TEXT("Karma remembers"), TEXT("Help people and the city looks after you. Rob, shoot and look away, and it fears you, but the police take an interest.")},
		{TEXT("Stocks"), TEXT("Trade them from the menu, anywhere. The index is steady. Everything else has good and bad spells. The broker takes 1%, and Smarts gives you a read on tomorrow.")},
		{TEXT("Crews own the streets"), TEXT("Work for them to earn respect, deals and protection, or tip off the police: a raid makes that crew's goods cost more all over town.")},
		{TEXT("Make your own brand"), TEXT("Buy parts in Griffith Park, Westwood and Downtown, then combine them at the lab in Long Beach. Order matters. Every neighborhood loves one trait and pays extra for it.")},
		{TEXT("Only money counts"), TEXT("On the last day, sell everything, then cash out at the Metro. Your score is cash, bank and shares, minus debt.")}};
	for (const auto& X : H) Row(X[0], TEXT(""), [this]() { Back(); }, true, X[1]);
}

/* ---------- the market ---------- */
void ACtController::PageTrade()
{
	const State& R = Mode()->Rules; int64 Up = 0; Begin(F_("Prices in %s", UTF8_TO_TCHAR(Places[R.At].Name)));
	for (const News& N : R.Items) Page.Body += (Page.Body.Len() ? TEXT("\n") : TEXT("")) + U(N.Text);
	for (int32 G : R.AllGoods())
	{
		const int64 P = R.Price(G); const int32 Have = R.Inv.Get(G); const FString Name = U(R.Name(G)); if (!Have && (!P || G >= MixFrom)) continue;
		FString Note = P ? F_("Usual price %s to %s.", *Money(R.Lo(G)), *Money(R.Hi(G))) : FString(G >= MixFrom && R.Refusal(G) == "quality" ? TEXT("Too rough for here.") : TEXT("Nobody here wants it today."));
		if (Have) { const int64 Diff = (int64)std::floor((R.SellPrice(G) - R.Cost.Get(G)) * Have + 0.5); Note = P ? F_("You hold %d, %s%s. ", Have, Diff > 0 ? TEXT("up ") : Diff < 0 ? TEXT("down ") : TEXT("even"), Diff ? *Money(FMath::Abs(Diff)) : TEXT("")) + Note : F_("You hold %d. ", Have) + Note; }
		FCtRow& X = Row(Have ? F_("%s  x%d", *Name, Have) : Name, P ? Money(P) : FString(TEXT("No buyers")), [this, G, Have]() { Show([this, G, Have]() { PageGood(G, Have > 0); }); }, true, Note);
		if (P) { X.Bar = FMath::Clamp((float)(P - R.Lo(G)) / FMath::Max(1, R.Hi(G) - R.Lo(G)), 0.02f, 1.f); X.Tone = P > R.Hi(G) ? -1 : P < R.Lo(G) ? 1 : 0; }
		// one press for the whole deal: sells all you hold, or fills your pockets
		const int32 N = Have ? R.MaxSell(G) : G < MixFrom ? R.MaxBuy(G) : 0; if (!P || !N) continue;
		X.Note = (Have ? F_("Q sells all %d for %s. ", N, *Money(R.SellPrice(G) * N)) : F_("Q buys %d for %s. ", N, *Money(P * N))) + X.Note;
		X.Quick = [this, G, N, Have]() { Do(MakeGood(Have ? "sell" : "buy", G, N), Have ? TEXT("sell") : TEXT("buy")); Flow(); };
		if (Have && R.SellPrice(G) > R.Cost.Get(G)) { Up += (int64)std::floor((R.SellPrice(G) - R.Cost.Get(G)) * N + 0.5); Page.All = [this]() { SellUp(); }; }
	}
	if (Page.All) Page.AllText = F_("X  Sell everything that is up: %s profit", *Money(Up));
	Page.Note = F_("Cash %s. Pockets %d of %d. The bar shows where a price sits in its usual range.", *Money(R.Cash), R.Used(), R.Capacity());
}
void ACtController::SellUp()
{
	const State& R = Mode()->Rules;
	for (int32 G : R.AllGoods()) if (R.Q.empty() && !R.Fight.On && !R.Over.On && R.Price(G) && R.MaxSell(G) > 0 && R.SellPrice(G) > R.Cost.Get(G)) Do(MakeGood("sell", G, R.MaxSell(G)), TEXT("sell"));
	Flow();
}
void ACtController::PageGood(int32 G, bool bSell)
{
	const State& R = Mode()->Rules; const int64 P = R.Price(G); const FString Name = U(R.Name(G)); const int32 Have = R.Inv.Get(G);
	Begin(P ? Name + TEXT(", ") + Money(P) : Name);
	if (G >= MixFrom)
	{
		const struct Mix& M = R.Mixes[G - MixFrom]; const std::string Why = R.Refusal(G); const int32 Love = R.LovedAt(R.At); FString T; for (int32 K : M.T) T += (T.Len() ? TEXT(", ") : TEXT("")) + FString(UTF8_TO_TCHAR(Traits[K]));
		Page.Body = U(State::Grade(M.Q)) + TEXT(". ") + T + TEXT(".\n") + (Why == "crew" ? F_("The %s have told everyone not to buy from you.", UTF8_TO_TCHAR(Crews[State::CrewAt(R.At)].Name)) : Why.size() ? FString(TEXT("They only buy solid or premium here.")) : F_("Buyers here want %d more. They love %s.", R.Demand(), UTF8_TO_TCHAR(Traits[Love])));
	}
	if (!P)
	{
		AmountRow(TEXT("Throw away"), Have, false, [this, G](int64 N) { if (Do(MakeGood("dump", G, N))) Back(); });
		if (!Page.Body.Len()) Page.Body = F_("Nobody in %s wants it today. You hold %d.", UTF8_TO_TCHAR(Places[R.At].Name), Have);
		return;
	}
	const int64 Each = bSell ? R.SellPrice(G) : P;
	FCtRow& A = AmountRow(bSell ? TEXT("Sell") : TEXT("Buy"), bSell ? R.MaxSell(G) : R.MaxBuy(G), false, [this, G, bSell](int64 N) { if (Do(MakeGood(bSell ? "sell" : "buy", G, N), bSell ? TEXT("sell") : TEXT("buy"))) Back(); });
	A.Value += TEXT("   ") + Money(Each * Amount);
	if (bSell)
	{
		const int64 D = (int64)std::floor((Each - R.Cost.Get(G)) * Amount + 0.5); FString T;
		if (R.Fresh.count(G) && R.Lv[Charm]) T = TEXT("You bought some here today, so charm adds nothing until you travel. "); else if (Each != P) T = F_("Your charm adds %s each. ", *Money(Each - P));
		A.Note = T + (Have ? F_("%s %s. You paid %s each on average.", D >= 0 ? TEXT("Profit") : TEXT("Loss"), *Money(FMath::Abs(D)), *Money((int64)std::floor(R.Cost.Get(G) + 0.5))) : FString(TEXT("You have none to sell.")));
	}
	else A.Note = Amount ? F_("Leaves %s cash and %d pockets.", *Money(R.Cash - P * Amount), R.Free() - (int32)Amount) : FString(R.Free() ? TEXT("You can't afford one.") : TEXT("Your pockets are full."));
	if (G < MixFrom) Row(bSell ? TEXT("Buy instead") : TEXT("Sell instead"), bSell ? F_("up to %d", R.MaxBuy(G)) : F_("you have %d", Have), [this, G, bSell]() { Open[Open.Num() - 1].Draw = [this, G, bSell]() { PageGood(G, !bSell); }; Amount = MAX_int64; Pick = 0; Redraw(); }, bSell ? R.MaxBuy(G) > 0 : Have > 0);
	Info(TEXT("Usual price"), Money(R.Lo(G)) + TEXT(" to ") + Money(R.Hi(G)));
	std::vector<std::pair<int, int>> Past; for (const auto& V : R.Seen) if (V.first != R.At && V.second.P.count(G)) Past.push_back({V.second.Day, V.first});
	std::sort(Past.rbegin(), Past.rend());
	for (int32 I = 0; I < (int32)Past.size() && I < 4; I++) { const int64 Was = R.Seen.at(Past[I].second).P.at(G); Info(F_("%s, day %d", UTF8_TO_TCHAR(Places[Past[I].second].Name), Past[I].first), Money(Was)).Tone = Was > P ? 1 : -1; }
}
void ACtController::PageMetro(bool bRoad)
{
	const State& R = Mode()->Rules; Begin(bRoad ? F_("Leaving %s", UTF8_TO_TCHAR(Places[R.At].Name)) : FString(TEXT("Where to?")), (bRoad ? InCar() ? TEXT("Pick where the freeway takes you. The drive takes a day, and your car comes with you.") : TEXT("Hitch a ride out. It takes a day.") : TEXT("Every ride takes a day.")) + (R.Debt ? F_(" Your debt grows to %s overnight.", *Money((int64)std::floor(R.Debt * (1 + R.DebtRate()) + 1e-6))) : FString()));
	if (R.Day >= R.Days)
	{
		Page.Body = TEXT("This is the last day. Sell what you hold first: goods count for nothing.");
		Row(TEXT("Cash out"), Money(R.Net()), [this]() { Show([this]() { PageFinish(); }); }); if (bRoad) Row(TEXT("Turn round"), TEXT(""), [this]() { Back(); }); return;
	}
	for (int32 I = 0; I < R.Stops(); I++)
	{
		if (bRoad && I == R.At) continue;
		const bool bHere = I == R.At; const Place& P = Places[I]; FString N;
		if (bHere) N = R.Classic ? TEXT("You are here. Pick another stop. ") : TEXT("Lie low for a day. Heat drops a lot, you heal a little, and the market changes. ");
		else
		{
			for (const std::string& S : P.Services) if (!R.Classic || S == "shark" || S == "bank" || S == "stash") N += (N.Len() ? TEXT(", ") : TEXT("")) + ServiceName(S, I);
			if (N.Len()) N += TEXT(". "); if (!R.Classic) N += P.Cops >= 70 ? TEXT("Heavy police. ") : P.Cops >= 40 ? TEXT("Some police. ") : TEXT("Light police. ");
			const auto V = R.Seen.find(I); N += V != R.Seen.end() ? F_("Last visit: day %d. ", V->second.Day) : FString(TEXT("Not visited yet. "));
			if (V != R.Seen.end()) { FString Paid; int32 K = 0; for (const auto& G : R.Inv.L) if (V->second.P.count(G.first) && K++ < 3) Paid += (Paid.Len() ? TEXT(", ") : TEXT("")) + U(R.Name(G.first)) + TEXT(" ") + Money(V->second.P.at(G.first)); if (Paid.Len()) N += TEXT("Paid then: ") + Paid + TEXT(". "); }
		}
		if (!R.Classic) N += F_("%s turf, %s. They love %s. ", UTF8_TO_TCHAR(Crews[State::CrewAt(I)].Name), *U(State::RepName(R.Rep[State::CrewAt(I)])).ToLower(), UTF8_TO_TCHAR(Traits[R.LovedAt(I)]));
		int64 Fetch = 0; const auto Was = R.Seen.find(I); if (!bHere && Was != R.Seen.end()) for (const auto& G : R.Inv.L) if (Was->second.P.count(G.first)) Fetch += (int64)Was->second.P.at(G.first) * G.second;
		if (Fetch) N = F_("What you hold would have made %s there on day %d. ", *Money(Fetch), Was->second.Day) + N;
		bool bTip = false; for (const Tip& T : R.Tips) if (T.At == I) { N += TEXT("Tip: ") + U(R.TipText(T)) + TEXT(" "); bTip = true; }
		Row(UTF8_TO_TCHAR(P.Name), bHere ? FString(R.Classic ? TEXT("You are here") : TEXT("Lie low here")) : bTip ? FString(TEXT("Tip")) : Fetch ? F_("%s, day %d", *Money(Fetch), Was->second.Day) : FString(), [this, I, bRoad]() { if (bRoad) Mode()->DriveTo(I); else Mode()->Ride(I); }, !(bHere && R.Classic), N);
	}
	if (bRoad) Row(TEXT("Turn round"), TEXT(""), [this]() { Back(); }, true, TEXT("Stay here for now."));
}
void ACtController::PageFinish()
{
	const State& R = Mode()->Rules; const int32 Left = R.Carried();
	Begin(TEXT("Cash out?"), (Left ? F_("You still hold %d goods. They count for nothing.", Left) : FString(TEXT("Your pockets are empty."))) + (R.Stash.Empty() ? TEXT("") : TEXT(" So does whatever is in the stash.")));
	Info(TEXT("Final net worth"), Money(R.Net())); Row(TEXT("Not yet"), TEXT(""), [this]() { Back(); }); Row(TEXT("Cash out"), TEXT(""), [this]() { Do(Make("finish")); Flow(); });
}

/* ---------- Boyle Heights ---------- */
void ACtController::PageBank(bool bIn)
{
	const State& R = Mode()->Rules; Begin(TEXT("Bank"), F_("You have %s here. It earns %d%% a day, and muggers can't touch it.", *Money(R.Bank), R.Classic ? 6 : 5));
	AmountRow(bIn ? TEXT("Deposit") : TEXT("Withdraw"), bIn ? R.Cash : R.Bank, true, [this, bIn](int64 N) { if (Do(Make(bIn ? "deposit" : "withdraw", 0, N), bIn ? TEXT("sell") : TEXT("buy"))) { Amount = MAX_int64; Flow(); } });
	Row(bIn ? TEXT("Withdraw instead") : TEXT("Deposit instead"), Money(bIn ? R.Bank : R.Cash), [this, bIn]() { Open[Open.Num() - 1].Draw = [this, bIn]() { PageBank(!bIn); }; Amount = MAX_int64; Pick = 0; Redraw(); });
}
void ACtController::PageShark(bool bRepay)
{
	const State& R = Mode()->Rules; Begin(TEXT("Loan shark"), F_("You owe %s. It grows %s%% every day.", *Money(R.Debt), *Decimal(R.DebtRate() * 100)) + (R.Classic ? TEXT("") : TEXT(" Past day 12 he sends collectors.")));
	AmountRow(bRepay ? TEXT("Pay back") : TEXT("Borrow"), bRepay ? FMath::Min(R.Cash, R.Debt) : (int64)R.MaxBorrow(), true, [this, bRepay](int64 N) { if (Do(Make(bRepay ? "repay" : "borrow", 0, N), bRepay ? TEXT("good") : TEXT("buy"))) { Amount = MAX_int64; Flow(); } }).Note = bRepay ? FString() : FString(R.Classic ? TEXT("Up to $5,000 a visit.") : TEXT("Up to $5,000 a visit, and never more than $25,000 owed."));
	Row(bRepay ? TEXT("Borrow instead") : TEXT("Pay back instead"), TEXT(""), [this, bRepay]() { Open[Open.Num() - 1].Draw = [this, bRepay]() { PageShark(!bRepay); }; Amount = MAX_int64; Pick = 0; Redraw(); });
}
void ACtController::PageStash()
{
	const State& R = Mode()->Rules; Begin(TEXT("Stash"), FString(TEXT("Goods here take no pockets and the police can't find them on you.")) + (R.Classic ? TEXT("") : TEXT(" Small chance of a break-in.")) + TEXT(" Collect them before the last day."));
	for (const auto& X : R.Inv.L) { const int32 G = X.first; Row(TEXT("Leave ") + U(R.Name(G)), F_("%d in your coat", X.second), [this, G]() { Show([this, G]() { PageStashGood(G, true); }); }); }
	for (const auto& X : R.Stash.L) { const int32 G = X.first; Row(TEXT("Take ") + U(R.Name(G)), F_("%d in the stash", X.second), [this, G]() { Show([this, G]() { PageStashGood(G, false); }); }); }
	if (Page.Rows.IsEmpty()) { Page.Body += TEXT("\nYour pockets and the stash are both empty."); Row(TEXT("Back"), TEXT(""), [this]() { Back(); }); }
}
void ACtController::PageStashGood(int32 G, bool bIn)
{
	const State& R = Mode()->Rules; Begin(U(R.Name(G))); AmountRow(bIn ? TEXT("Leave") : TEXT("Take"), bIn ? R.Inv.Get(G) : FMath::Min(R.Stash.Get(G), R.Free()), false, [this, G, bIn](int64 N) { if (Do(MakeGood(bIn ? "stash" : "unstash", G, N))) Back(); });
	Page.Note = F_("%d pockets free.", R.Free());
}

/* ---------- training and work ---------- */
void ACtController::Energy()
{
	const State& R = Mode()->Rules; Page.Note = F_("Energy today: %d of %d. ", R.Energy, R.MaxEnergy()) + (R.Energy ? TEXT("Each go uses 1.") : TEXT("Ride or lie low to start a new day.")); if (Result.Len()) Page.Note = Result + TEXT("\n") + Page.Note;
}
void ACtController::SkillInfo(int32 K) { const State& R = Mode()->Rules; FCtRow& X = Info(UTF8_TO_TCHAR(Skills[K].Name), FString::FromInt(R.Lv[K])); X.Bar = FMath::Min(1.f, (R.Lv[K] + (R.Lv[K] < MaxSkill ? (float)R.Xp[K] / State::Need(R.Lv[K]) : 0)) / MaxSkill); X.Tone = 1; Info(TEXT("   ") + SkillText(R, K)); }
void ACtController::KarmaInfo()
{
	const State& R = Mode()->Rules; const int32 K = R.Karma; FCtRow& X = Info(TEXT("Karma"), U(R.KarmaName()) + TEXT(", ") + Signed(K)); X.Bar = (K + 100) / 200.f; X.Tone = K < 0 ? -1 : 1;
	Page.Body += (Page.Body.Len() ? TEXT("\n") : TEXT("")) + FString(K >= 60 ? TEXT("Police mostly leave you alone, strangers help you, and someone will save your life once.") : K >= 20 ? TEXT("Fewer police and muggers, and friends share more.") : K > -20 ? TEXT("Kindness brings luck and quiet police. Cruelty brings fear and money.") : TEXT("Muggers avoid you, collectors hesitate, guns cost 30% less and robberies pay more. But police come more often."));
}
void ACtController::TrainRow(const TCHAR* At, int32 K, const TCHAR* What)
{
	const State& R = Mode()->Rules; const std::string Where = TCHAR_TO_UTF8(At); const int64 P = R.TrainPrice(Where, K); const bool bMax = R.Lv[K] >= MaxSkill; const int32 Left = State::Need(R.Lv[K]) - R.Xp[K];
	SkillInfo(K);
	Row(bMax ? TEXT("Nothing left to learn") : What, bMax ? TEXT("") : P ? Money(P) : FString(TEXT("Free")), [this, Where, K]() { Action A = Make("train", K); A.At = Where; if (Do(A, TEXT("good"))) { const State& S = Mode()->Rules; Result = S.Last.Up ? F_("%s is now %d.", UTF8_TO_TCHAR(Skills[K].Name), S.Lv[K]) : FString(TEXT("Good session. Getting there.")); Flow(); } }, !bMax && R.Energy > 0 && R.Cash >= P, bMax ? FString() : F_("%d more %s to level %d.", Left, Left > 1 ? TEXT("sessions") : TEXT("session"), R.Lv[K] + 1));
}
void ACtController::PageTrain(const FString& Kind)
{
	if (Kind == TEXT("gym")) { Begin(TEXT("Gym"), TEXT("Iron, chalk and a heavy bag held together with tape.")); TrainRow(TEXT("gym"), Str, TEXT("Lift weights")); TrainRow(TEXT("gym"), Tough, TEXT("Spar")); }
	else if (Kind == TEXT("courts")) { Begin(TEXT("Handball courts"), TEXT("Old men with bad knees will run you off the wall. Free, if you can take it.")); TrainRow(TEXT("courts"), Agi, TEXT("Play handball")); }
	else if (Kind == TEXT("track")) { Begin(TEXT("Hiking trail"), TEXT("Up to the observatory and back. Then again. Free.")); TrainRow(TEXT("track"), Tough, TEXT("Run the hill")); }
	else { Begin(TEXT("College"), TEXT("Night classes. Accounting, mostly. It turns out to be useful.")); TrainRow(TEXT("college"), Smarts, TEXT("Take a class")); }
	Energy();
}
void ACtController::PagePub()
{
	const State& R = Mode()->Rules; Begin(TEXT("The pub")); TrainRow(TEXT("pub"), Charm, TEXT("Work the room"));
	Row(TEXT("Arm wrestle"), Money(R.WrestleStake()), [this]() { if (Do(Make("wrestle"), TEXT("punch"))) { const struct Result& L = Mode()->Rules.Last; Result = L.Win ? F_("You win %s.", *Money(L.N)) : F_("Your arm hits the table. %s gone.", *Money(L.N)); Flow(); } }, R.Energy > 0 && R.Cash >= R.WrestleStake(), F_("Your strength gives you a %s chance. Even money.", *Percent(R.WrestleOdds())));
	Row(TEXT("Hire a runner"), Money(R.CrewPrice()), [this]() { Do(Make("hire"), TEXT("good")); Flow(); }, R.Cash >= R.CrewPrice() && R.Crew < 10, F_("Ten more pockets, and they take a bullet before you do. You have %d of 10.", R.Crew));
	Row(TEXT("Buy the bartender a drink"), Money(R.TipPrice()), [this]() { Do(Make("tip"), TEXT("good")); Flow(); }, R.Cash >= R.TipPrice() && R.Day < R.Days, TEXT("They hear about busts and shipments up to three days early, and they are never wrong."));
	for (const Tip& T : R.Tips) Info(U(R.TipText(T))); Energy();
}
void ACtController::PageOffice(bool bBurgers)
{
	const State& R = Mode()->Rules;
	if (bBurgers) Begin(TEXT("Burger stand"), TEXT("Paper hat included. Charm earns tips. Honest work also cools your heat a little."));
	else
	{
		const Job* Next = nullptr; for (const Job& J : Jobs) if (J.Need > R.Lv[Smarts]) { Next = &J; break; }
		Begin(TEXT("Office job"), F_("You are in: %s. ", UTF8_TO_TCHAR(R.JobNow().Name)) + (Next ? F_("%s needs Smarts %d and pays %s.", UTF8_TO_TCHAR(Next->Name), Next->Need, *Money(Next->Pay)) : FString(TEXT("There is nowhere higher to go."))) + TEXT(" Honest work also cools your heat a little."));
	}
	Row(TEXT("Work a shift"), Money(bBurgers ? 150 + 50 * R.Lv[Charm] : R.JobNow().Pay), [this, bBurgers]() { Action A = Make("work"); A.At = bBurgers ? "burgers" : "office"; if (Do(A, TEXT("sell"))) { Result = F_("Shift done. %s earned.", *Money(Mode()->Rules.Last.N)); Flow(); } }, R.Energy > 0); Energy();
}
void ACtController::PageKitchen()
{
	const State& R = Mode()->Rules; const bool bGave = R.Gave == R.Day; Begin(TEXT("Soup kitchen"), TEXT("Long tables, bad coffee, good people.")); KarmaInfo();
	Row(TEXT("Serve lunch"), TEXT("Karma +6"), [this]() { if (Do(Make("volunteer"), TEXT("good"))) { Result = TEXT("Forty bowls served. Someone calls you sweetheart."); Flow(); } }, R.Energy > 0);
	Row(bGave ? FString(TEXT("You already gave today")) : TEXT("Donate ") + Money(R.Donation()), bGave ? TEXT("") : TEXT("Karma +10"), [this]() { if (Do(Make("donate"), TEXT("good"))) { Result = F_("%s buys a lot of soup.", *Money(Mode()->Rules.Last.N)); Flow(); } }, !bGave && R.Cash >= R.Donation()); Energy();
}
void ACtController::PageAlley()
{
	const State& R = Mode()->Rules; Begin(TEXT("Dark alley"), TEXT("People cut through here to save two minutes. You could rob one.")); KarmaInfo();
	Row(TEXT("Rob someone"), TEXT("Karma -12"), [this]() { if (Do(Make("rob"), TEXT("punch"))) { const struct Result& L = Mode()->Rules.Last; Result = L.Win ? F_("You get %s. They don't chase you.", *Money(L.N)) : FString(TEXT("They fight back. You lose 15 health.")); Flow(); } }, R.Energy > 0 && R.Health > 15, R.Health > 15 ? F_("Your strength gives you a %s chance. If it goes wrong you lose 15 health. Heat goes up either way.", *Percent(R.RobOdds())) : FString(TEXT("You are too hurt to try."))); Energy();
}

/* ---------- shops ---------- */
void ACtController::PageBags()
{
	const State& R = Mode()->Rules; Begin(TEXT("Luggage shop"), F_("You have %d pockets. Each of these is yours for the rest of the run. Your chance to outrun the police is now %s.", R.Capacity(), *Percent(R.RunOdds())));
	for (int32 I = 0; I < (int32)Bags.size(); I++) { const Bag& B = Bags[I]; const bool bMine = std::count(R.BagsOwned.begin(), R.BagsOwned.end(), I) > 0; Row(F_("%s, +%d", UTF8_TO_TCHAR(B.Name), B.N), bMine ? FString(TEXT("Yours")) : Money(B.Price), [this, I]() { Do(Make("bag", I), TEXT("good")); Flow(); }, !bMine && R.Cash >= B.Price, FString(UTF8_TO_TCHAR(B.Text)) + (B.Slow > 0 ? F_(" %s harder to outrun police.", *Percent(B.Slow)) : FString())); }
}
void ACtController::PageGuns()
{
	const State& R = Mode()->Rules; Begin(TEXT("Gun shop"), F_("You can carry %d (%d now). Each takes %d pockets. More runners, more hands.", R.Crew + 2, R.GunCount(), GunSpace));
	for (int32 I = 0; I < (int32)Guns.size(); I++)
	{
		const int32 Have = R.Guns.Get(I); Row(UTF8_TO_TCHAR(Guns[I].Name), Money(R.GunPrice(I)), [this, I]() { const bool bFirst = !Mode()->Rules.GunCount(); if (Do(Make("gun", I), TEXT("good"))) { if (bFirst) Result = TEXT("Press 1 in the street to draw it. Hold the right mouse button to aim."); Flow(); } }, R.Cash >= R.GunPrice(I) && R.Free() >= GunSpace && R.GunCount() < R.Crew + 2, F_("Damage %d. You have %d.", Guns[I].Dmg, Have));
		if (Have) Row(F_("Sell a %s", UTF8_TO_TCHAR(Guns[I].Name)), Money(R.GunPrice(I) / 2), [this, I]() { Do(Make("sellgun", I), TEXT("sell")); Flow(); });
	}
	Page.Note = Result;
}
void ACtController::PageHomes()
{
	const State& R = Mode()->Rules; Begin(TEXT("Apartments"), TEXT("A better place means more energy every day, and healing overnight. The money is spent, so buy early or not at all."));
	for (int32 I = 0; I < (int32)Homes.size(); I++) { const Home& H = Homes[I]; Row(UTF8_TO_TCHAR(H.Name), I == R.HomeAt ? FString(TEXT("Yours")) : I < R.HomeAt ? FString() : Money(H.Price), [this, I]() { Do(Make("home", I), TEXT("good")); Flow(); }, I > R.HomeAt && R.Cash >= H.Price, F_("%d energy a day", H.Energy) + (H.Heal ? F_(", heals %d overnight.", H.Heal) : FString(TEXT(".")))); }
}
void ACtController::PageDoctor()
{
	const State& R = Mode()->Rules; const bool bWell = R.Health >= R.MaxHp(); Begin(TEXT("Doctor"), bWell ? FString(TEXT("You are in perfect health. The doctor is almost disappointed.")) : F_("Health %d of %d. No questions, no paperwork.", R.Health, R.MaxHp()));
	if (bWell) Row(TEXT("Leave"), TEXT(""), [this]() { Back(); }); else Row(TEXT("Full health"), Money(R.DoctorPrice()), [this]() { Do(Make("doctor"), TEXT("good")); Flow(); }, R.Cash >= R.DoctorPrice());
}
void ACtController::PageShop()
{
	const State& R = Mode()->Rules; Begin(ShopName(R.At), F_("Parts for your lab in Long Beach. One of each makes %d. Each takes a pocket (%d free).", PackSize, R.Free()));
	for (int32 I : State::ShopParts(R.At))
	{
		const int32 P = R.PartPrice(I), Can = FMath::Min(R.Free(), (int32)FMath::Min<int64>(R.Cash / P, 9999)); const FString Name = U(State::PartName(I)), Note = (I < 3 ? F_("Base %d, starts %s.", I + 1, UTF8_TO_TCHAR(Traits[Bases[I].Trait])) : F_("Adds %s.", UTF8_TO_TCHAR(Traits[I - 3]))) + F_(" You have %d.", R.Parts.Get(I));
		for (int32 N : {1, 4}) Row(F_("%s  x%d", *Name, N), Money((int64)P * N), [this, I, N]() { Do(Make("part", I, N), TEXT("buy")); Flow(); }, Can >= N, Note);
	}
	Page.Note = Result;
}
void ACtController::PageCasino()
{
	const State& R = Mode()->Rules; static const TCHAR* const C[] = {TEXT("Red"), TEXT("Black"), TEXT("Green")};
	Begin(TEXT("Casino"), F_("Red and black pay even money. Green pays 17 to 1. Table limit %s.", *Money(BetMax)));
	Row(TEXT("Bet on"), F_("<  %s  >", C[Colour]), [this]() { Colour = (Colour + 1) % 3; Redraw(); }).Change = [this](int32 D) { Colour = (Colour + 3 + D) % 3; };
	if (Amount == MAX_int64) Amount = 500;
	AmountRow(TEXT("Spin"), R.Energy ? FMath::Min<int64>(R.Cash, BetMax) : 0, true, [this](int64 N) { if (Do(Make("bet", Colour, N), TEXT("spin"))) { const struct Result& L = Mode()->Rules.Last; Result = F_("It lands on %s. ", *FString(C[L.Hit]).ToLower()) + (L.Win ? F_("You win %s.", *Money(L.N)) : F_("You lose %s.", *Money(L.N))); Mode()->Play(L.Win ? TEXT("good") : TEXT("bad")); Flow(); } }); Energy();
}

/* ---------- the lab ---------- */
void ACtController::PageLab()
{
	const State& R = Mode()->Rules; const struct Batch& B = R.Batch;
	const auto Upgrade = [&]() { if (R.LabLv >= (int32)Labs.size()) return; const Lab& L = Labs[R.LabLv]; Row((R.LabLv ? TEXT("Upgrade to ") : TEXT("Set up ")) + FString(UTF8_TO_TCHAR(L.Name)).ToLower(), Money(L.Price), [this]() { if (Do(Make("lab"), TEXT("good"))) { LabBase = Mode()->Rules.LabLv - 1; LabMix.clear(); } Flow(); }, R.Cash >= L.Price, F_("Makes up to %d at a time, with up to %d parts", L.Packs * PackSize, L.Slots) + (R.LabLv ? F_(", and unlocks %s.", UTF8_TO_TCHAR(Bases[R.LabLv].Name)) : FString(TEXT(".")))); };
	if (!R.LabLv) { Begin(TEXT("Lab"), TEXT("Make your own brand. Buy a base and some parts in Griffith Park, Westwood and Downtown, bring them here, and combine them.\nEach one adds a trait. Some react with a trait that is already there and turn it into something better, or much worse. Order matters.\nEvery neighborhood loves one trait and pays 30% extra for it.")); Upgrade(); return; }
	if (B.On)
	{
		const bool bReady = R.Day >= B.Ready; Begin(TEXT("Lab"), bReady ? FString(TEXT("The batch is done.")) : F_("Making %d. Ready on day %d.\nHigh heat can bring the police here while you wait.", B.N, B.Ready));
		if (bReady) Row(R.Free() ? TEXT("See how it turned out") : TEXT("No free pockets"), TEXT(""), [this]() { Do(Make("collect"), TEXT("good")); Mode()->SaveKnown(); Flow(); }, R.Free() > 0 || B.Bad);
		Upgrade(); if (Page.Rows.IsEmpty()) Row(TEXT("Back"), TEXT(""), [this]() { Back(); }); Page.Note = Result; return;
	}
	const Lab& L = Labs[R.LabLv - 1]; LabBase = FMath::Clamp(LabBase, 0, R.LabLv - 1); std::map<int, int> Needs; const Mixed X = State::Mixing(LabBase, LabMix, &R.Known); const int32 Packs = R.PacksFor(LabBase, LabMix, &Needs); const double Mid = Bases[LabBase].Unit * X.X;
	FString Recipe = UTF8_TO_TCHAR(Bases[LabBase].Name), T, Short; for (int32 K : LabMix) Recipe += TEXT(" + ") + FString(UTF8_TO_TCHAR(Mixers[K])); for (int32 K : X.T) T += (T.Len() ? TEXT(", ") : TEXT("")) + FString(UTF8_TO_TCHAR(Traits[K])); for (const auto& N : Needs) if (R.Parts.Get(N.first) < N.second) Short += (Short.Len() ? TEXT(", ") : TEXT("")) + U(State::PartName(N.first)).ToLower();
	Begin(TEXT("Lab"), Recipe + TEXT("\n") + T + TEXT(". ") + (X.Unsure ? FString(TEXT("Something will react. Make it once to find out what.")) : F_("Sells for about %s to %s each, more where they love it.", *Money((int64)(Mid * 0.85)), *Money((int64)(Mid * 1.15)))));
	Row(TEXT("Base"), F_("<  %s  >", UTF8_TO_TCHAR(Bases[LabBase].Name)), [this]() { LabBase = (LabBase + 1) % Mode()->Rules.LabLv; Redraw(); }).Change = [this](int32 D) { const int32 N = Mode()->Rules.LabLv; LabBase = (LabBase + N + D) % N; };
	for (int32 I = 0; I < 8; I++) Row(F_("Add %s", *FString(UTF8_TO_TCHAR(Mixers[I])).ToLower()), F_("have %d", R.Parts.Get(I + 3)), [this, I]() { LabMix.push_back(I); Redraw(); }, (int32)LabMix.size() < L.Slots, F_("Adds %s. Up to %d, in order.", UTF8_TO_TCHAR(Traits[I]), L.Slots));
	Row(TEXT("Remove last"), TEXT(""), [this]() { if (!LabMix.empty()) LabMix.pop_back(); Redraw(); }, !LabMix.empty());
	Row(TEXT("Method"), F_("<  %s  >", UTF8_TO_TCHAR(Methods[LabHow].Name)), [this]() { LabHow = (LabHow + 1) % 3; Redraw(); }, true, F_("%s, %s chance it fails. Care and Smarts raise quality. Hollywood, Downtown and Westwood refuse rough work.", *Days(Methods[LabHow].Days), *Percent(R.FailOdds(LabHow)))).Change = [this](int32 D) { LabHow = (LabHow + 3 + D) % 3; };
	Row(LabMix.empty() ? FString(TEXT("Add parts first")) : !Packs ? TEXT("You need ") + Short : !R.Energy ? FString(TEXT("No energy left today")) : F_("Make %d", Packs * PackSize), TEXT(""), [this]() { Action A = Make("cook"); A.B = LabBase; A.How = LabHow; A.Mix = LabMix; if (Do(A, TEXT("good"))) LabMix.clear(); Flow(); }, Packs > 0 && !LabMix.empty() && R.Energy > 0);
	Upgrade(); Page.Note = Result;
}

/* ---------- crews ---------- */
void ACtController::PageCrew()
{
	const State& R = Mode()->Rules; const int32 C = State::CrewAt(R.At), Rp = R.Rep[C]; const Deal D = R.DealNow(); const auto Was = R.Dealt.find(C); const int32 Wait = Was == R.Dealt.end() ? 0 : Was->second + DealWait - R.Day, Cool = R.Snitched ? R.Snitched + SnitchWait - R.Day : 0;
	Begin(UTF8_TO_TCHAR(Crews[C].Name), Rp >= 60 ? TEXT("You are family. Better deals, more buyers, and somebody watching for the police.") : Rp >= 25 ? TEXT("They like you. You get deals here, more buyers, and no muggers.") : Rp > -25 ? TEXT("They do not know you yet. Selling their own goods here annoys them.") : Rp > -60 ? TEXT("They want you gone. Expect a toll, and nobody here buys what you make.") : TEXT("You are marked. They will not even give you work.")); Page.Color = Hex(Crews[C].Color);
	const auto Bar = [&](int32 I) { FCtRow& X = Info(UTF8_TO_TCHAR(Crews[I].Name), U(State::RepName(R.Rep[I])) + TEXT(", ") + Signed(R.Rep[I])); X.Bar = (R.Rep[I] + 100) / 200.f; X.Tone = R.Rep[I] < 0 ? -1 : 1; Info(TEXT("   ") + CrewGoods(I) + TEXT(".") + (R.RaidedFor(I, R.Day) ? TEXT(" Raided right now.") : TEXT(""))); };
	Bar(C);
	if (Rp >= 25) { if (D.Good >= 0 && Wait <= 0) Row(F_("Friend's price: %s", UTF8_TO_TCHAR(Goods[D.Good].Name)), Money(D.Price), [this]() { Show([this]() { PageDeal(); }); }, true, TEXT("One bundle, then nothing for three days.")); else Info(Wait > 0 ? TEXT("Next deal in ") + Days(Wait) + TEXT(".") : FString(TEXT("No deals while the police are around."))); }
	for (int32 I = 0; I < 3; I++) Row(UTF8_TO_TCHAR(Errands[I].Name), R.ErrandDay == R.Day ? FString(TEXT("Done for today")) : F_("%s, %s", *Percent(R.ErrandOdds(I)), UTF8_TO_TCHAR(Skills[Errands[I].Skill].Name)), [this, I]() { Do(Make("errand", I), TEXT("sell")); Flow(); }, R.ErrandDay != R.Day && R.Energy > 0 && Rp > -60, F_("Work for them. One job a day, for 1 energy. You have %d.", R.Energy));
	Row(R.Gifted == R.Day ? TEXT("Gift already sent today") : TEXT("Send a gift"), Money(R.Tribute()), [this]() { Do(Make("tribute"), TEXT("good")); Flow(); }, R.Gifted != R.Day && R.Cash >= R.Tribute(), TEXT("Respect up 8."));
	for (int32 K = 0; K < 3; K++) { const int32 I = (C + K) % 3; Row(F_("Report the %s", UTF8_TO_TCHAR(Crews[I].Name)), Cool > 0 ? TEXT("In ") + Days(Cool) : FString(TEXT("Police")), [this, I]() { Do(Make("snitch", I)); Flow(); }, Cool <= 0 && R.Energy > 0 && R.Day < R.Days && !R.RaidedFor(I, R.Day + 1), F_("A raid makes a crew's goods cost about 60%% more, all over town, for four days. %s chance it works, %s chance they find out it was you.", *Percent(R.SnitchOdds()), *Percent(R.TraceOdds()))); }
	Bar((C + 1) % 3); Bar((C + 2) % 3); Page.Note = Result;
}
void ACtController::PageDeal()
{
	const State& R = Mode()->Rules; const Deal D = R.DealNow(); if (D.Good < 0) { Begin(TEXT("No deal"), TEXT("Come back another day.")); Row(TEXT("Back"), TEXT(""), [this]() { Back(); }); return; }
	Begin(F_("%s, %s", UTF8_TO_TCHAR(Goods[D.Good].Name), *Money(D.Price)), TEXT("A friend's price. One bundle, then nothing for three days."));
	FCtRow& A = AmountRow(TEXT("Buy"), FMath::Min<int64>(FMath::Min(D.N, R.Free()), R.Cash / D.Price), false, [this](int64 N) { if (Do(Make("deal", 0, N), TEXT("buy"))) { const FString Keep = Result; Back(); Result = Keep; Redraw(); } });
	A.Value += TEXT("   ") + Money(D.Price * Amount); // after AmountRow, which sets Amount
}

/* ---------- stocks ---------- */
static FString Move(double X) { return F_("%s%.1f%%", X >= 0 ? TEXT("+") : TEXT("-"), FMath::Abs(X * 100)); }
void ACtController::PageStocks()
{
	const State& R = Mode()->Rules; const int64 V = R.StockValue(); double Paid = 0; for (const auto& X : R.Port.L) Paid += X.second * R.PortCost.Get(X.first);
	Begin(TEXT("Stocks"), V ? F_("Your shares are worth %s, %s %s.", *Money(V), V >= Paid ? TEXT("up") : TEXT("down"), *Money(FMath::Abs(V - (int64)Paid))) : FString(TEXT("The index creeps up most days. Everything else runs hot and cold for days at a time, so watch the line. The broker takes 1% each way."))); Page.Color = Hex(0x1f6b45);
	for (const News& N : R.StockNews()) Page.Body += TEXT("\n") + U(N.Text);
	for (int32 I = 0; I < (int32)Stocks.size(); I++)
	{
		const int32 Have = R.Port.Get(I); FCtRow& X = Row(UTF8_TO_TCHAR(Stocks[I].Name), Money(R.StockPrice(I)) + TEXT("  ") + Move(R.StockMove(I)), [this, I]() { Show([this, I]() { PageStock(I, true); }); Amount = 1; Redraw(); }, true, F_("%s. ", UTF8_TO_TCHAR(Stocks[I].Risk)) + (Have ? F_("You have %s, worth %s.", *Count(Have), *Money((int64)Have * R.StockPrice(I))) : FString()));
		X.Tone = R.StockMove(I) >= 0 ? 1 : -1; for (int32 D = 9; D >= 0; D--) X.Spark.Add((float)R.QuoteOn(I, R.Day - D).P);
	}
}
void ACtController::PageStock(int32 I, bool bBuy)
{
	const State& R = Mode()->Rules; const int64 P = R.StockPrice(I), Have = R.Port.Get(I); const int32 N = FMath::Min(R.Day + 9, 20); Begin(F_("%s, %s", UTF8_TO_TCHAR(Stocks[I].Name), *Money(P))); Page.Color = Hex(0x1f6b45);
	for (int32 D = N - 1; D >= 0; D--) Page.Chart.Add((float)R.QuoteOn(I, R.Day - D).P);
	Page.ChartLine = (float)R.PortCost.Get(I); Page.ChartFrom = Days(N - 1) + TEXT(" ago"); Page.ChartTo = TEXT("Today ") + Move(R.StockMove(I));
	if (const int32 Way = R.Read(I)) Page.Body = F_("Your read: %s tomorrow. Right about %s of the time.", Way > 0 ? TEXT("up") : TEXT("down"), *Percent(R.ReadOdds())); else if (!R.Lv[Smarts]) Page.Body = TEXT("Train Smarts to get a read on tomorrow.");
	FCtRow& A = AmountRow(bBuy ? TEXT("Buy") : TEXT("Sell"), bBuy ? R.MaxShares(I) : Have, false, [this, I, bBuy](int64 K) { if (Do(Make(bBuy ? "sbuy" : "ssell", I, K), bBuy ? TEXT("buy") : TEXT("sell"))) Back(); }); A.Value += TEXT("   ") + Money(P * Amount);
	if (bBuy) A.Note = F_("Leaves %s cash after the 1%% fee. You can afford %s.", *Money(R.Cash - P * Amount - State::Fee(P * Amount)), *Count(R.MaxShares(I)));
	else { const int64 D = (int64)std::floor((P - R.PortCost.Get(I)) * Amount + 0.5) - State::Fee(P * Amount); A.Note = F_("%s %s.", D >= 0 ? TEXT("Profit") : TEXT("Loss"), *Money(FMath::Abs(D))); }
	Row(bBuy ? TEXT("Sell instead") : TEXT("Buy instead"), F_("you have %s", *Count(Have)), [this, I, bBuy]() { Open[Open.Num() - 1].Draw = [this, I, bBuy]() { PageStock(I, !bBuy); }; Amount = bBuy ? MAX_int64 : 1; Pick = 0; Redraw(); }, !bBuy || Have > 0);
}

/* ---------- yourself ---------- */
void ACtController::PageYou()
{
	const State& R = Mode()->Rules; Begin(R.Classic ? FString(TEXT("Your coat")) : R.Who.empty() ? FString(TEXT("You")) : U(R.Who)); NetChart(Page, R); Page.Color = Hex(0x3a3a40);
	if (!R.Classic) { Page.Body = F_("%s. %s material. Train at the gym (Venice), courts (Boyle Heights), trail (Griffith Park), college (Westwood) and pub (Hollywood).", UTF8_TO_TCHAR(Homes[R.HomeAt].Name), UTF8_TO_TCHAR(R.JobNow().Name)); }
	Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
	Info(TEXT("Net worth, not counting goods"), Money(R.Net())); Info(TEXT("Standing"), U(State::Rank(R.Net()))); Info(TEXT("Trading profit so far"), Money(R.Profit)).Tone = R.Profit >= 0 ? 1 : -1;
	if (!R.Classic) { KarmaInfo(); for (int32 K = 0; K < SkillCount; K++) SkillInfo(K); }
	for (const auto& X : R.Inv.L) Info(F_("%d %s", X.second, *U(R.Name(X.first))), F_("paid %s each", *Money((int64)R.Cost.Get(X.first))));
	for (const auto& X : R.Parts.L) { const int32 I = X.first; Row(F_("%d %s", X.second, *U(State::PartName(I))), TEXT("Throw away"), [this, I]() { Do(Make("toss", I)); Flow(); }); }
	for (const auto& X : R.Guns.L) Info(R.Classic ? TEXT("Gun") : UTF8_TO_TCHAR(Guns[X.first].Name), FString::FromInt(X.second));
	Info(TEXT("Pockets in total"), F_("%d (coat %d, strength %d, bags %d, runners %d)", R.Capacity(), R.Coat, R.Lv[Str] * 3, R.BagRoom(), R.Crew * 10));
	for (const auto& X : R.Stash.L) Info(U(R.Name(X.first)) + TEXT(" in the stash"), FString::FromInt(X.second));
	for (const Tip& T : R.Tips) Info(TEXT("Tip: ") + U(R.TipText(T)));
}
FCtRow& ACtController::Option(const FString& Label, const FString& Value, TFunction<void(int32)> Change, const FString& Note)
{
	FCtRow& R = Row(Label, F_("<  %s  >", *Value), [this, Change]() { Change(1); Mode()->Play(TEXT("tap")); Redraw(); }, true, Note); R.Change = Change; return R;
}
void ACtController::PageSettings()
{
	UCtSave* S = Mode()->Prefs(); Begin(TEXT("Settings")); Page.bFull = bTitle;
	Row(TEXT("Graphics"), TEXT(""), [this]() { Show([this]() { PageGraphics(); }); }, true, TEXT("Shadows, lighting, textures and how sharp the picture is."));
	Row(TEXT("Picture"), TEXT(""), [this]() { Show([this]() { PagePicture(); }); }, true, TEXT("Colour, glow, film grain, motion blur and smooth edges."));
	Row(TEXT("Display"), TEXT(""), [this]() { WantMode = -1; Show([this]() { PageDisplay(); }); }, true, TEXT("Window, resolution, vertical sync and frame rate."));
	Row(TEXT("Controls and camera"), TEXT(""), [this]() { Show([this]() { PageControls(); }); }, true, TEXT("Look speed, inverted look and field of view."));
	Option(TEXT("Volume"), Mode()->SoundOn() ? Percent(S->Volume) : FString(TEXT("Off")), [this, S](int32 D) { const int32 Was = Mode()->SoundOn() ? FMath::RoundToInt32(S->Volume * 10) : 0, V = FMath::Clamp(Was + D, 0, 10); S->bSound = V > 0; if (V) S->Volume = V / 10.f; Mode()->SaveGame(); });
	Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
}
struct FCtQuality { const TCHAR *Name, *Note; int32 (UGameUserSettings::*Get)() const; void (UGameUserSettings::*Set)(int32); int32 Best; }; // Best suits an RTX 3060 class card
static const FCtQuality Qualities[] = {
	{TEXT("Lighting"), TEXT("How light bounces around the city. The heaviest setting."), &UGameUserSettings::GetGlobalIlluminationQuality, &UGameUserSettings::SetGlobalIlluminationQuality, 2},
	{TEXT("Reflections"), TEXT("Glass, cars and wet ground. Heavy."), &UGameUserSettings::GetReflectionQuality, &UGameUserSettings::SetReflectionQuality, 2},
	{TEXT("Shadows"), TEXT("How sharp shadows are and how far they reach. Heavy."), &UGameUserSettings::GetShadowQuality, &UGameUserSettings::SetShadowQuality, 2},
	{TEXT("Textures"), TEXT("Surface detail. Uses graphics memory more than speed."), &UGameUserSettings::GetTextureQuality, &UGameUserSettings::SetTextureQuality, 3},
	{TEXT("Edges"), TEXT("Smooths jagged edges and fills in detail when render scale is below 100%."), &UGameUserSettings::GetAntiAliasingQuality, &UGameUserSettings::SetAntiAliasingQuality, 3},
	{TEXT("Effects"), TEXT("Sky, haze and lights in the air."), &UGameUserSettings::GetVisualEffectQuality, &UGameUserSettings::SetVisualEffectQuality, 2},
	{TEXT("Post processing"), TEXT("Glow, motion blur and lens effects."), &UGameUserSettings::GetPostProcessingQuality, &UGameUserSettings::SetPostProcessingQuality, 3},
	{TEXT("View distance"), TEXT("How far away small things are drawn."), &UGameUserSettings::GetViewDistanceQuality, &UGameUserSettings::SetViewDistanceQuality, 2},
	{TEXT("Shading"), TEXT("Detail in how surfaces take the light."), &UGameUserSettings::GetShadingQuality, &UGameUserSettings::SetShadingQuality, 2}};
static FString Level(int32 N) { static const TCHAR* const L[] = {TEXT("Low"), TEXT("Medium"), TEXT("High"), TEXT("Epic"), TEXT("Cinematic")}; return N < 0 ? TEXT("Custom") : L[FMath::Min(N, 4)]; }
static void Keep(UGameUserSettings* G) { G->ApplyNonResolutionSettings(); G->SaveSettings(); }
static float Scale(const UGameUserSettings* G) { float Part = 0, Now = 0, Low = 0, High = 0; G->GetResolutionScaleInformationEx(Part, Now, Low, High); return Now > 0 ? Now : 70; }
void ACtController::PageGraphics()
{
	UGameUserSettings* G = UGameUserSettings::GetGameUserSettings(); Begin(TEXT("Graphics"), TEXT("Changes show straight away. If the game stutters, lower render scale first, then lighting.")); Page.bFull = bTitle; if (!G) { Row(TEXT("Back"), TEXT(""), [this]() { Back(); }); return; }
	int32 All = (G->*Qualities[0].Get)(); bool bBest = FMath::RoundToInt32(Scale(G)) == 80; for (const FCtQuality& Q : Qualities) { const int32 N = (G->*Q.Get)(); if (N != All) All = -1; bBest = bBest && N == Q.Best; }
	Row(TEXT("Recommended"), bBest ? TEXT("In use") : TEXT(""), [this, G]() { for (const FCtQuality& Q : Qualities) (G->*Q.Set)(Q.Best); G->SetResolutionScaleValueEx(80); Keep(G); Mode()->Play(TEXT("good")); Redraw(); }, true, TEXT("A balance for an RTX 3060 class card at 1080p."));
	Option(TEXT("Everything"), Level(All), [G, All](int32 D) { const int32 N = All < 0 ? (D > 0 ? 3 : 0) : (All + D + 4) % 4; for (const FCtQuality& Q : Qualities) (G->*Q.Set)(N); Keep(G); }, TEXT("Sets every line below at once, apart from render scale."));
	Option(TEXT("Render scale"), FString::FromInt(FMath::RoundToInt32(Scale(G))) + TEXT("%"), [G](int32 D) { int32 N = FMath::RoundToInt32(Scale(G) / 5) * 5 + D * 5; N = N > 100 ? 50 : N < 50 ? 100 : N; G->SetResolutionScaleValueEx((float)N); Keep(G); }, TEXT("How much of the screen's resolution is really drawn. Lower is faster and softer."));
	for (const FCtQuality& Q : Qualities) { const FCtQuality* P = &Q; Option(Q.Name, Level((G->*Q.Get)()), [G, P](int32 D) { (G->*P->Set)((FMath::Clamp((G->*P->Get)(), 0, 3) + D + 4) % 4); Keep(G); }, Q.Note); }
	Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
}
void ACtController::PagePicture()
{
	UCtSave* S = Mode()->Prefs(); Begin(TEXT("Picture"), TEXT("Changes show straight away.")); Page.bFull = bTitle;
	static const TCHAR* const Styles[] = {TEXT("Summer"), TEXT("Natural"), TEXT("Old film")}; static const TCHAR* const Ways[] = {TEXT("TSR"), TEXT("TAA"), TEXT("FXAA"), TEXT("Off")};
	const auto Step = [this](float& V, int32 D) { V = FMath::Clamp(FMath::RoundToInt32(V * 4) + D, 0, 8) / 4.f; Mode()->SaveGame(); };
	Option(TEXT("Colour"), Styles[FMath::Clamp(S->Colour, 0, 2)], [this, S](int32 D) { S->Colour = (S->Colour + D + 3) % 3; Mode()->SaveGame(); }, TEXT("Summer is warm and sunny. Natural leaves colours alone. Old film is faded."));
	Option(TEXT("Glow"), Percent(S->Glow), [S, Step](int32 D) { Step(S->Glow, D); }, TEXT("How much bright lights and the sun bleed into the picture."));
	Option(TEXT("Film grain"), Percent(S->Grain), [S, Step](int32 D) { Step(S->Grain, D); }, TEXT("Fine noise, strongest in the shadows."));
	Option(TEXT("Motion blur"), Percent(S->Blur), [S, Step](int32 D) { Step(S->Blur, D); });
	Option(TEXT("Lens effects"), S->bLens ? TEXT("On") : TEXT("Off"), [this, S](int32) { S->bLens = !S->bLens; Mode()->SaveGame(); }, TEXT("Darker corners, a hint of flare and colour at the edges."));
	Option(TEXT("Smooth edges"), Ways[FMath::Clamp(S->Smooth, 0, 3)], [this, S](int32 D) { S->Smooth = (S->Smooth + D + 4) % 4; Mode()->SaveGame(); }, TEXT("TSR looks best. FXAA is fastest but shimmers."));
	Option(TEXT("Sharpness"), Percent(S->Sharp), [S, Step](int32 D) { Step(S->Sharp, D); });
	Row(TEXT("Reset these"), TEXT(""), [this, S]() { S->Colour = S->Smooth = 0; S->Glow = S->Grain = S->Blur = S->Sharp = 1; S->bLens = true; Mode()->SaveGame(); Mode()->Play(TEXT("good")); Redraw(); });
	Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
}
void ACtController::PageDisplay()
{
	UGameUserSettings* G = UGameUserSettings::GetGameUserSettings(); UCtSave* S = Mode()->Prefs(); Begin(TEXT("Display")); Page.bFull = bTitle; if (!G) { Row(TEXT("Back"), TEXT(""), [this]() { Back(); }); return; }
	static const TCHAR* const Modes[] = {TEXT("Fullscreen"), TEXT("Borderless"), TEXT("Window")};
	if (WantMode < 0) { WantMode = FMath::Clamp((int32)G->GetFullscreenMode(), 0, 2); WantSize = G->GetScreenResolution(); }
	Option(TEXT("Window"), Modes[WantMode], [this](int32 D) { WantMode = (WantMode + D + 3) % 3; }, TEXT("Borderless is the easiest to switch out of with Alt and Tab."));
	const FIntPoint Size = WantMode == 1 ? G->GetDesktopResolution() : WantSize;
	if (WantMode == 1) Row(TEXT("Resolution"), F_("%d x %d", Size.X, Size.Y), nullptr, false, TEXT("Borderless always matches your screen. Lower render scale in Graphics for more speed."));
	else Option(TEXT("Resolution"), F_("%d x %d", Size.X, Size.Y), [this](int32 D)
	{
		TArray<FIntPoint> All; UKismetSystemLibrary::GetSupportedFullscreenResolutions(All); TArray<FIntPoint> Fit; int32 At = 0;
		for (const FIntPoint& R : All) if (R.Y >= 720) { if (R.X * R.Y <= WantSize.X * WantSize.Y) At = Fit.Num(); Fit.Add(R); }
		if (Fit.Num()) WantSize = Fit[(At + D + Fit.Num()) % Fit.Num()];
	});
	const bool bNew = WantMode != (int32)G->GetFullscreenMode() || (WantMode != 1 && WantSize != G->GetScreenResolution());
	Row(TEXT("Apply"), bNew ? TEXT("Not applied yet") : TEXT(""), [this, G, Size]() { G->SetFullscreenMode(EWindowMode::ConvertIntToWindowMode(WantMode)); G->SetScreenResolution(Size); G->ApplySettings(false); G->ConfirmVideoMode(); G->SaveSettings(); WantMode = -1; Mode()->Play(TEXT("good")); Redraw(); }, bNew, TEXT("Uses the window and resolution above."));
	Option(TEXT("Vertical sync"), G->IsVSyncEnabled() ? TEXT("On") : TEXT("Off"), [G](int32) { G->SetVSyncEnabled(!G->IsVSyncEnabled()); Keep(G); }, TEXT("Stops the picture tearing, but controls feel slightly slower."));
	const int32 Rate = FMath::RoundToInt32(G->GetFrameRateLimit());
	Option(TEXT("Frame rate limit"), Rate > 0 ? FString::FromInt(Rate) : FString(TEXT("None")), [G, Rate](int32 D) { static const int32 L[] = {30, 60, 75, 90, 120, 144, 0}; int32 At = 6; for (int32 I = 0; I < 6; I++) if (L[I] == Rate) At = I; G->SetFrameRateLimit((float)L[(At + D + 7) % 7]); Keep(G); });
	Option(TEXT("Show frame rate"), S->bFps ? TEXT("On") : TEXT("Off"), [this, S](int32) { S->bFps = !S->bFps; Mode()->SaveGame(); });
	Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
}
void ACtController::PageControls()
{
	UCtSave* S = Mode()->Prefs(); Begin(TEXT("Controls and camera")); Page.bFull = bTitle;
	const auto Speed = [this](float& V, int32 D) { V = FMath::Clamp(FMath::RoundToInt32(V * 10) + D, 2, 30) / 10.f; Mode()->SaveGame(); };
	Option(TEXT("Mouse speed"), Percent(S->MouseSpeed), [S, Speed](int32 D) { Speed(S->MouseSpeed, D); });
	Option(TEXT("Gamepad look speed"), Percent(S->PadSpeed), [S, Speed](int32 D) { Speed(S->PadSpeed, D); });
	Option(TEXT("Invert up and down"), S->bInvert ? TEXT("On") : TEXT("Off"), [this, S](int32) { S->bInvert = !S->bInvert; Mode()->SaveGame(); });
	Option(TEXT("Field of view"), FString::FromInt(FMath::RoundToInt32(S->Fov)), [this, S](int32 D) { S->Fov = (float)FMath::Clamp(FMath::RoundToInt32(S->Fov) + D * 5, 60, 110); Mode()->SaveGame(); }, TEXT("How wide the camera sees on foot. 80 is normal."));
	Row(TEXT("Reset these"), TEXT(""), [this, S]() { S->MouseSpeed = S->PadSpeed = 1; S->Fov = 80; S->bInvert = false; Mode()->SaveGame(); Mode()->Play(TEXT("good")); Redraw(); });
	Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
}
void ACtController::PagePrices()
{
	Begin(F_("Prices in %s", UTF8_TO_TCHAR(Places[Mode()->Rules.At].Name)), TEXT("Find a dealer to trade.")); const State& S = Mode()->Rules; for (int32 G : S.AllGoods()) if (S.Price(G) && (G < MixFrom || S.Inv.Get(G))) { FCtRow& X = Info(U(S.Name(G)), Money(S.Price(G))); X.Bar = FMath::Clamp((float)(S.Price(G) - S.Lo(G)) / FMath::Max(1, S.Hi(G) - S.Lo(G)), 0.02f, 1.f); X.Tone = S.Price(G) > S.Hi(G) ? -1 : S.Price(G) < S.Lo(G) ? 1 : 0; } Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
}

/* ---------- the phone ---------- */
void ACtController::OpenPhone() { bPhone = true; Show([this]() { PagePhone(); }); }
void ACtController::PagePhone()
{
	const State& R = Mode()->Rules; const int32 New = Mode()->Unread(); Begin(UTF8_TO_TCHAR(Places[R.At].Name), F_("Day %d of %d", R.Day, R.Days)); Page.Color = Hex(0x1c1c22);
	Row(TEXT("Messages"), New ? F_("%d new", New) : FString(), [this]() { Show([this]() { PageContacts(); }); }).Tone = New ? 1 : 0;
	Row(TEXT("Map"), Mode()->bWay ? TEXT("On") : TEXT(""), [this]() { Show([this]() { PagePlaces(); }); }, true, TEXT("Mark a place and follow the white dot."));
	Row(TEXT("Prices"), TEXT(""), [this]() { Show([this]() { PagePrices(); }); });
	if (!R.Classic) Row(TEXT("Stocks"), Money(R.StockValue()), [this]() { Show([this]() { PageStocks(); }); });
	Row(R.Classic ? TEXT("Your coat") : TEXT("You"), TEXT(""), [this]() { Show([this]() { PageYou(); }); });
	Row(TEXT("Settings"), TEXT(""), [this]() { Show([this]() { PageSettings(); }); });
	Row(TEXT("Put it away"), TEXT(""), [this]() { CloseMenu(); });
}
void ACtController::PageContacts()
{
	const State& R = Mode()->Rules; Begin(TEXT("Messages")); Page.Color = Hex(0x1f6b45); TArray<int32> Who; Who.Add(R.At);
	const TArray<FCtText>& All = Mode()->Prefs()->Texts; for (int32 I = All.Num() - 1; I >= 0; I--) Who.AddUnique(All[I].Who);
	for (int32 I = 0; I < R.Stops(); I++) if (R.Seen.count(I)) Who.AddUnique(I);
	for (int32 W : Who)
	{
		FString Last; for (const FCtText& T : All) if (T.Who == W) Last = T.Text; const int32 New = Mode()->Unread(W);
		Row(ACtGameMode::WhoName(W), New ? F_("%d new", New) : W < 100 ? FString(UTF8_TO_TCHAR(Places[W].Name)) : FString(), [this, W]() { Mode()->ReadTexts(W); Show([this, W]() { PageChat(W); }); }, true, Last).Tone = New ? 1 : 0;
	}
}
void ACtController::Send(int32 Who, const FString& Mine, const FString& Reply) { Mode()->Text(Who, Mine, true); Mode()->Text(Who, Reply); Mode()->ReadTexts(Who); Mode()->Play(TEXT("tap")); Mode()->SaveGame(); Redraw(); }
/** What a dealer texts back about prices: the ones furthest from their usual middle first. */
FString ACtController::Quote(int32 Place) const
{
	const State& R = Mode()->Rules; const bool bHere = Place == R.At; const auto V = R.Seen.find(Place); if (!bHere && V == R.Seen.end()) return TEXT("Do I know you? Come by first.");
	std::vector<std::pair<double, int>> L; const auto Price = [&](int32 G) -> int64 { if (bHere) return R.Price(G); const auto I = V->second.P.find(G); return I == V->second.P.end() ? 0 : I->second; };
	for (int32 G : R.AllGoods()) if (G < MixFrom && Price(G)) L.push_back({-FMath::Abs((Price(G) - R.Lo(G)) / (double)FMath::Max(1, R.Hi(G) - R.Lo(G)) - 0.5), G});
	std::sort(L.begin(), L.end()); FString S = bHere ? FString(TEXT("Today:")) : F_("Last I saw you, day %d:", V->second.Day);
	for (int32 I = 0; I < (int32)L.size() && I < 5; I++) { const int32 G = L[I].second; const double X = (Price(G) - R.Lo(G)) / (double)FMath::Max(1, R.Hi(G) - R.Lo(G)); S += F_("\n%s %s%s", *U(R.Name(G)), *Money(Price(G)), X > 1 ? TEXT(", crazy high") : X > 0.75 ? TEXT(", high") : X < 0 ? TEXT(", dirt cheap") : X < 0.25 ? TEXT(", low") : TEXT("")); }
	return S + (bHere ? TEXT("") : TEXT("\nWill have moved since."));
}
void ACtController::PageChat(int32 Who)
{
	const State& R = Mode()->Rules; Begin(ACtGameMode::WhoName(Who)); Page.Color = Who < 100 ? PlaceColor(Who) : Hex(0x3a3a40);
	for (const FCtText& T : Mode()->Prefs()->Texts) if (T.Who == Who) { FCtBubble B; B.Text = T.Text; B.Day = T.Day; B.bMine = T.bMine; Page.Chat.Add(B); }
	const auto Mark = [this](const TCHAR* Kind) { const FCtSpot* Best = nullptr; double D = 1e12; for (const FCtSpot& S : Mode()->City->Spots) if (S.Kind == Kind) { const double X = FVector::Dist2D(S.At, GetPawn()->GetActorLocation()); if (X < D) { D = X; Best = &S; } } if (Best) { Mode()->Way = Best->At; Mode()->bWay = true; } return Best ? Best->Name : FString(); };
	if (Who < 100)
	{
		const bool bHere = Who == R.At;
		if (bHere) Row(TEXT("Meet me"), TEXT(""), [this, Who]() { const bool bCome = Mode()->CallDealer(); Send(Who, TEXT("Can you come to me?"), bCome ? TEXT("On my way. Stay where you are.") : Mode()->Stars() > 0 ? TEXT("With all those sirens? No chance.") : TEXT("Can't get to you there. Try another corner.")); }, true, TEXT("They walk over, and you trade at today's prices."));
		Row(bHere ? TEXT("What's good today?") : TEXT("What were you paying?"), TEXT(""), [this, Who, bHere]() { Send(Who, bHere ? TEXT("What's good today?") : TEXT("What were you paying?"), Quote(Who)); });
		if (bHere) Row(TEXT("Where are you?"), TEXT(""), [this, Who, Mark]() { const FString N = Mark(TEXT("dealer")); Send(Who, TEXT("Where are you?"), N.Len() ? N + TEXT(". I put it on your map.") : FString(TEXT("Around."))); }, true, TEXT("Marks the nearest dealer on your map."));
	}
	else if (Who == ECtWho::Shark)
	{
		Row(TEXT("How much do I owe?"), TEXT(""), [this]() { const State& S = Mode()->Rules; Send(ECtWho::Shark, TEXT("How much do I owe?"), S.Debt ? Money(S.Debt) + TEXT(". Tomorrow it's ") + Money((int64)std::floor(S.Debt * (1 + S.DebtRate()) + 1e-6)) + TEXT(".") : FString(TEXT("Nothing. We're square. For now."))); });
		Row(TEXT("Where do I pay?"), TEXT(""), [this, Mark]() { const FString N = Mark(TEXT("shark")); Send(ECtWho::Shark, TEXT("Where do I pay?"), N.Len() ? TEXT("Quick Loans. It's on your map.") : TEXT("Boyle Heights. Quick Loans. Bring cash.")); });
	}
	else if (Who == ECtWho::Crew) Row(TEXT("Any work?"), TEXT(""), [this, Mark]() { const State& S = Mode()->Rules; Mark(TEXT("crew")); Send(ECtWho::Crew, TEXT("Any work?"), S.ErrandDay == S.Day ? TEXT("You did your bit today. Tomorrow.") : !S.Energy ? TEXT("You look beat. Rest first.") : TEXT("Always. We're on your map.")); });
	Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
}
void ACtController::PagePlaces()
{
	const State& R = Mode()->Rules; Begin(TEXT("Map"), TEXT("Pick a place to mark it.")); const FVector Me = GetPawn() ? GetPawn()->GetActorLocation() : FVector::ZeroVector;
	if (Mode()->bWay) Row(TEXT("Clear the mark"), TEXT(""), [this]() { Mode()->bWay = false; Redraw(); });
	std::vector<std::pair<double, int>> L; const TArray<FCtSpot>& Spots = Mode()->City->Spots;
	for (int32 I = 0; I < Spots.Num(); I++) if (Spots[I].Name.Len() && (!R.Classic || Spots[I].Kind != TEXT("crew"))) L.push_back({FVector::Dist2D(Spots[I].At, Me), I});
	std::sort(L.begin(), L.end());
	for (const auto& X : L) { const FVector To = Spots[X.second].At; Row(Spots[X.second].Kind == TEXT("crew") ? FString(UTF8_TO_TCHAR(Crews[State::CrewAt(R.At)].Name)) : Spots[X.second].Name, F_("%d m", (int32)(X.first / 100)), [this, To]() { Mode()->Way = To; Mode()->bWay = true; CloseMenu(); }); }
	Row(TEXT("Back"), TEXT(""), [this]() { Back(); });
}
void ACtController::PagePause()
{
	const State& R = Mode()->Rules; Begin(F_("Day %d of %d", R.Day, R.Days)); for (const FCtLine& L : Mode()->Headlines()) Page.Body += (Page.Body.Len() ? TEXT("\n") : TEXT("")) + L.Text;
	Page.Title = TEXT("Paused"); Page.Body = F_("Day %d of %d", R.Day, R.Days) + (Page.Body.Len() ? TEXT("\n") : TEXT("")) + Page.Body;
	Row(TEXT("Back to the street"), TEXT(""), [this]() { CloseMenu(); });
	Row(R.Classic ? TEXT("Your coat") : TEXT("You"), TEXT(""), [this]() { Show([this]() { PageYou(); }); });
	if (!R.Classic) Row(TEXT("Stocks"), Money(R.StockValue()), [this]() { Show([this]() { PageStocks(); }); });
	Row(TEXT("Phone"), Mode()->Unread() ? F_("%d new", Mode()->Unread()) : FString(), [this]() { CloseAll(); OpenPhone(); }, true, TEXT("Text dealers, check prices and mark places on the map. T opens it in the street."));
	Row(TEXT("Today's prices"), TEXT(""), [this]() { Show([this]() { PagePrices(); }); });
	Row(TEXT("Settings"), TEXT(""), [this]() { Show([this]() { PageSettings(); }); }, true, TEXT("Graphics, display, controls and volume."));
	Row(TEXT("How to play"), TEXT(""), [this]() { Show([this]() { PageHow(); }); });
	Row(TEXT("Sound"), Mode()->SoundOn() ? TEXT("On") : TEXT("Off"), [this]() { Mode()->ToggleSound(); Redraw(); });
	Row(TEXT("Save and go to title"), TEXT(""), [this]() { Mode()->SaveGame(); OpenTitle(); });
	Row(TEXT("Save and quit"), TEXT(""), [this]() { Mode()->SaveGame(); UKismetSystemLibrary::QuitGame(this, this, EQuitPreference::Quit, false); });
}

void ACtController::Talk(ACtNpc* To)
{
	ACtGameMode* M = Mode(); const State& R = M->Rules;
	if (R.Talked == R.Day) { M->Say(TEXT("You already talked to somebody today.")); return; }
	if (!R.Energy) { M->Say(TEXT("You are out of energy for today.")); return; }
	if (Do(Make("talk"))) { Friend = To; To->Listen(600); Flow(); }
}
void ACtController::Use()
{
	ACtGameMode* M = Mode(); const FCtSpot* S = M->City->SpotNear(GetPawn()->GetActorLocation()); if (!S) return;
	if (M->Stars() > 0) { M->Say(TEXT("Not with the police after you.")); return; }
	const FString K = S->Kind;
	if (K == TEXT("dealer")) { Show([this]() { PageTrade(); }); return; }
	if (K == TEXT("metro")) { Show([this]() { PageMetro(); }); return; }
	if (!M->Rules.Has(TCHAR_TO_UTF8(*K)) || (K == TEXT("crew") && M->Rules.Classic)) { M->Say(TEXT("Closed. The old rules only have the shark, the bank and the stash.")); return; }
	if (K == TEXT("lab")) { LabBase = FMath::Max(0, M->Rules.LabLv - 1); LabHow = 1; LabMix.clear(); }
	Show([this, K]()
	{
		if (K == TEXT("bank")) PageBank(true); else if (K == TEXT("shark")) PageShark(true); else if (K == TEXT("stash")) PageStash(); else if (K == TEXT("pub")) PagePub(); else if (K == TEXT("bags")) PageBags();
		else if (K == TEXT("kitchen")) PageKitchen(); else if (K == TEXT("shop")) PageShop(); else if (K == TEXT("office")) PageOffice(false); else if (K == TEXT("burgers")) PageOffice(true); else if (K == TEXT("doctor")) PageDoctor();
		else if (K == TEXT("casino")) PageCasino(); else if (K == TEXT("guns")) PageGuns(); else if (K == TEXT("homes")) PageHomes(); else if (K == TEXT("alley")) PageAlley(); else if (K == TEXT("lab")) PageLab(); else if (K == TEXT("crew")) PageCrew(); else PageTrain(K);
	});
}
