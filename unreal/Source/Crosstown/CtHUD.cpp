#include "CtHUD.h"
#include "CtCar.h"
#include "CtCharacter.h"
#include "CtCity.h"
#include "CtController.h"
#include "CtGameMode.h"
#include "CtNpc.h"
#include "CtSky.h"
#include "CanvasItem.h"
#include "Engine/Canvas.h"
#include "Engine/Font.h"
#include "EngineUtils.h"
#include "Fonts/FontMeasure.h"
#include "Framework/Application/SlateApplication.h"
#include "Rendering/SlateRenderer.h"
#include "Fonts/CompositeFont.h"
#include "Misc/App.h"
#include "Misc/Paths.h"

static const FLinearColor White(0.96f, 0.95f, 0.93f), Dim(0.62f, 0.6f, 0.58f), Red(0.8f, 0.05f, 0.05f), Amber(1, 0.6f, 0.1f), Bad(1, 0.22f, 0.16f), Green(0.25f, 0.75f, 0.35f), Shade(0.008f, 0.008f, 0.01f, 0.82f);
static FString Usd(int64 N) { return (N < 0 ? TEXT("-$") : TEXT("$")) + FText::AsNumber(FMath::Abs(N)).ToString(); }

FSlateFontInfo ACtHUD::Style(float Size) const
{
	if (!Bebas) Bebas = MakeShared<FStandaloneCompositeFont>(NAME_None, FPaths::ConvertRelativePathToFull(FPaths::ProjectContentDir() / TEXT("Fonts/BebasNeue-Regular.ttf")), EFontHinting::Default, EFontLoadingPolicy::LazyLoad);
	return FSlateFontInfo(Bebas, FMath::Max(9, FMath::RoundToInt32(Size * K * 0.84f)));
}
void ACtHUD::Write(const FString& Text, float X, float Y, float Size, const FLinearColor& Color, float Align, bool bBold)
{
	const FSlateFontInfo Font = Style(Size);
	const FVector2D Box(FSlateApplication::Get().GetRenderer()->GetFontMeasureService()->Measure(Text, Font));
	FCanvasTextItem T(FVector2D(X * K - Box.X * Align, Y * K), FText::FromString(Text), Font, Color);
	if (!Face) Face = LoadObject<UFont>(nullptr, TEXT("/Engine/EngineFonts/Roboto.Roboto"));
	T.Font = Face;
	T.EnableShadow(FLinearColor(0, 0, 0, 0.8f)); T.BlendMode = SE_BLEND_Translucent;
	Canvas->DrawItem(T);
}
void ACtHUD::Block(float X, float Y, float W, float H, const FLinearColor& Color)
{
	FCanvasTileItem T(FVector2D(X * K, Y * K), FVector2D(W * K, H * K), Color); T.BlendMode = SE_BLEND_Translucent; Canvas->DrawItem(T);
}

void ACtHUD::Map(const ACtGameMode* Mode, const APawn* Me)
{
	const float W = 300, H = 210, X0 = 36, Y0 = 1080 - 36 - H - 22; const FVector At = Me->GetActorLocation(); const float Scale = Cast<ACtCar>(Me) ? 0.011f : 0.018f;
	Block(X0 - 3, Y0 - 3, W + 6, H + 6, FLinearColor(0, 0, 0, 0.7f)); Block(X0, Y0, W, H, FLinearColor(0.09f, 0.09f, 0.1f, 0.9f));
	// north stays up; a road is a strip clipped to the frame
	const auto Strip = [&](float X, float Y, float SX, float SY, const FLinearColor& C) { const float A = FMath::Max(X, X0), B = FMath::Max(Y, Y0), D = FMath::Min(X + SX, X0 + W), E = FMath::Min(Y + SY, Y0 + H); if (D > A && E > B) Block(A, B, D - A, E - B, C); };
	const float CX = X0 + W / 2, CY = Y0 + H / 2; const Ct::Grid& G = Mode->City->Grid;
	const auto MX = [&](double X) { return CX + (float)(X - At.X) * Scale; }; const auto MY = [&](double Y) { return CY + (float)(Y - At.Y) * Scale; };
	if (Mode->City->HasBeach()) { Strip(MX(-60000), MY(-60000), 27000 * Scale, 120000 * Scale, FLinearColor(0.05f, 0.16f, 0.24f)); Strip(MX(-33000), MY(-60000), 6600 * Scale, 120000 * Scale, FLinearColor(0.42f, 0.34f, 0.2f)); }
	if (Mode->City->Place == 7) Strip(MX(-60000), MY(27800), 120000 * Scale, 30000 * Scale, FLinearColor(0.05f, 0.16f, 0.24f));
	const float RoadW = (float)G.Road * Scale; const Ct::Vec A = G.Cross(0, 0), B = G.Cross(G.CrossX() - 1, G.CrossY() - 1);
	for (int32 I = 0; I < G.CrossX(); I++) Strip(MX(G.Cross(I, 0).X) - RoadW / 2, MY(A.Y) - RoadW / 2, RoadW, (float)(B.Y - A.Y) * Scale + RoadW, FLinearColor(0.42f, 0.42f, 0.44f));
	for (int32 J = 0; J < G.CrossY(); J++) Strip(MX(A.X) - RoadW / 2, MY(G.Cross(0, J).Y) - RoadW / 2, (float)(B.X - A.X) * Scale + RoadW, RoadW, FLinearColor(0.42f, 0.42f, 0.44f));
	const auto Dot = [&](const FVector& P, float S, const FLinearColor& C, bool bEdge) { float X = MX(P.X), Y = MY(P.Y); if (bEdge) { X = FMath::Clamp(X, X0 + S / 2, X0 + W - S / 2); Y = FMath::Clamp(Y, Y0 + S / 2, Y0 + H - S / 2); } Strip(X - S / 2, Y - S / 2, S, S, C); return FVector2D(X, Y); };
	for (const FCtSpot& S : Mode->City->Spots) if (S.Name.Len()) { const FVector2D P = Dot(S.At, 16, S.Kind == TEXT("metro") ? Red : S.Kind == TEXT("dealer") ? Green : Amber, true); Write(S.Name.Left(1), P.X, P.Y - 9, 14, White, 0.5f); }
	if (Mode->Stars() > 0)
	{
		const FLinearColor Flash = FMath::Fmod(GetWorld()->GetTimeSeconds(), 0.5) < 0.25 ? Red : FLinearColor(0.1f, 0.25f, 1);
		for (TActorIterator<ACtCar> It(GetWorld()); It; ++It) if (It->Driver == ECtDriver::Police) Dot(It->GetActorLocation(), 10, Flash, false);
		for (TActorIterator<ACtNpc> It(GetWorld()); It; ++It) if (It->bCop && !It->IsDead()) Dot(It->GetActorLocation(), 7, Flash, false);
	}
	if (Mode->Runner()) Dot(Mode->Runner()->GetActorLocation(), 14, FLinearColor(0.25f, 0.6f, 1), true);
	for (const FCtExit& E : Mode->City->Exits) Dot(E.At, 12, FLinearColor(0, 0.35f, 0.22f), false);
	if (Mode->bWay) { Dot(Mode->Way, 22, FLinearColor(0, 0, 0), true); Dot(Mode->Way, 16, White, true); Write(FString::Printf(TEXT("%d m"), (int32)(FVector::Dist2D(Mode->Way, At) / 100)), X0 + W, Y0 - 28, 20, White, 1); }
	const float Yaw = FMath::DegreesToRadians(Me->GetActorRotation().Yaw); const FVector2D F(FMath::Cos(Yaw), FMath::Sin(Yaw)), R(-F.Y, F.X), O(CX * K, CY * K);
	FCanvasTriangleItem Arrow(O + F * 12 * K, O - F * 8 * K + R * 8 * K, O - F * 8 * K - R * 8 * K, GWhiteTexture); Arrow.SetColor(White); Canvas->DrawItem(Arrow);
	Block(X0, Y0 + H + 6, W, 10, FLinearColor(0, 0, 0, 0.7f)); Block(X0, Y0 + H + 6, W * FMath::Min(1.f, (float)Mode->Rules.Health / Mode->Rules.MaxHp()), 10, Mode->Rules.Health > 30 ? Green : Red);
	if (const ACtCharacter* C = Cast<ACtCharacter>(Me)) Block(X0, Y0 + H + 18, W * C->Stamina, 4, FLinearColor(0.3f, 0.6f, 0.9f));
}

float ACtHUD::Wide(const FString& Text, float Size, bool bBold) const
{
	const FSlateFontInfo Font = Style(Size);
	return (float)FVector2D(FSlateApplication::Get().GetRenderer()->GetFontMeasureService()->Measure(Text, Font)).X / K;
}
void ACtHUD::Wrap(const FString& Text, float Width, float Size, TArray<FString>& Out) const
{
	TArray<FString> Parts; Text.ParseIntoArray(Parts, TEXT("\n"));
	for (const FString& P : Parts)
	{
		TArray<FString> Words; P.ParseIntoArray(Words, TEXT(" ")); FString Line;
		for (const FString& T : Words) { const FString Longer = Line.Len() ? Line + TEXT(" ") + T : T; if (Line.Len() && Wide(Longer, Size, false) > Width) { Out.Add(Line); Line = T; } else Line = Longer; }
		if (Line.Len()) Out.Add(Line);
	}
}
void ACtHUD::Stroke(float X0, float Y0, float X1, float Y1, float Thick, const FLinearColor& Color)
{
	FCanvasLineItem L(FVector2D(X0 * K, Y0 * K), FVector2D(X1 * K, Y1 * K)); L.LineThickness = Thick * K; L.SetColor(Color); Canvas->DrawItem(L);
}
void ACtHUD::Curve(const TArray<float>& V, float X, float Y, float W, float H, float Thick, const FLinearColor& Color, float Line)
{
	if (V.Num() < 2) return;
	float Low = V[0], High = V[0]; for (float P : V) { Low = FMath::Min(Low, P); High = FMath::Max(High, P); }
	if (Line > 0) { Low = FMath::Min(Low, Line); High = FMath::Max(High, Line); }
	const float Span = FMath::Max(1.f, High - Low); const auto At = [&](float P) { return Y + H - (P - Low) / Span * H; };
	if (Line > 0) for (float D = 0; D < W; D += 14) Stroke(X + D, At(Line), X + D + 7, At(Line), 1.5f, Dim);
	for (int32 I = 1; I < V.Num(); I++) Stroke(X + W * (I - 1) / (V.Num() - 1), At(V[I - 1]), X + W * I / (V.Num() - 1), At(V[I]), Thick, Color);
}

void ACtHUD::Menu(const ACtController* C)
{
	const FCtPage& P = C->Page; const bool bBig = P.bFull && P.Title == TEXT("CROSSTOWN"), bPhone = P.bPhone; const float X = bPhone ? Canvas->SizeX / K - 850 : 60, W = bPhone ? 460 : 760, In = W - 48, RowH = bPhone ? 48 : 44, TopH = bBig ? 130 : 78, Floor = bPhone ? 985 : 1040; float Y = bBig ? 120 : bPhone ? 156 : 60;
	if (bPhone)
	{
		Block(X - 22, 92, W + 44, 936, FLinearColor(0.02f, 0.02f, 0.024f, 1)); Block(X - 18, 96, W + 36, 928, FLinearColor(0.16f, 0.16f, 0.18f, 1)); Block(X - 14, 100, W + 28, 920, FLinearColor(0.004f, 0.004f, 0.005f, 1)); // the case
		Block(X, 114, W, 890, FLinearColor(0.018f, 0.019f, 0.024f, 1)); Block(X + W / 2 - 52, 120, 104, 24, FLinearColor(0, 0, 0, 1));
		const ACtGameMode* Mode = GetWorld()->GetAuthGameMode<ACtGameMode>(); Write(FString::Printf(TEXT("%02d:%02d"), (int32)Mode->Sky->Hour, (int32)(FMath::Frac(Mode->Sky->Hour) * 60)), X + 24, 121, 20, White);
		for (int32 I = 0; I < 4; I++) Block(X + W - 78 + I * 8, 138 - I * 4 - 4, 5, 4 + I * 4, White); Block(X + W - 42, 126, 24, 12, White); Block(X + W - 18, 129, 3, 6, White);
	}
	if (P.bFull) { Block(0, 0, Canvas->SizeX / K, 1080, FLinearColor(0, 0, 0, 0.45f)); }
	C->Areas.Reset(); const auto Area = [&](float AX, float AY, float AW, float AH, int32 Id) { FCtArea A; A.Box = FBox2D(FVector2D(AX, AY) * K, FVector2D(AX + AW, AY + AH) * K); A.Id = Id; C->Areas.Add(A); };
	Block(X, Y, W, TopH, P.Color); const float Shift = P.Face.A > 0 ? 62 : 0;
	if (Shift > 0) { Block(X + 20, Y + 14, 50, 50, P.Face); Write(P.Title.Left(1), X + 45, Y + 19, 32, White, 0.5f); }
	const float Fit = FMath::Min(bBig ? 88.f : 36.f, (In - Shift - (P.bForced || bBig ? 0 : 44)) / FMath::Max(1.f, Wide(P.Title, 36, true)) * 36); Write(P.Title, X + 24 + Shift, Y + (TopH - Fit * 1.25f) / 2, Fit, White);
	if (!P.bForced && !bBig) { const bool bOver = C->Under() == FCtArea::Close; Block(X + W - 56, Y + 16, 40, TopH - 32, FLinearColor(0, 0, 0, bOver ? 0.7f : 0.3f)); Write(TEXT("X"), X + W - 36, Y + TopH / 2 - 16, 24, White, 0.5f); Area(X + W - 56, Y + 16, 40, TopH - 32, FCtArea::Close); }
	Y += TopH;
	TArray<FString> Lines; Wrap(P.Body, In, 22, Lines);
	if (Lines.Num()) { Block(X, Y, W, Lines.Num() * 30 + 24, Shade); for (int32 I = 0; I < Lines.Num(); I++) Write(Lines[I], X + 24, Y + 12 + I * 30, 22, White, 0, false); Y += Lines.Num() * 30 + 24; }
	if (bPhone && P.Rows.Num() && P.Chat.Num())
	{	// the newest texts that fit above the replies
		const float Bottom = Floor - 12 - P.Rows.Num() * RowH - 100, Room = Bottom - Y; float Used = 10; int32 First = P.Chat.Num(); TArray<TArray<FString>> Text; Text.SetNum(P.Chat.Num());
		for (int32 I = P.Chat.Num() - 1; I >= 0; I--) { Wrap(P.Chat[I].Text, W * 0.68f, 20, Text[I]); const float H = Text[I].Num() * 26 + 18 + 8 + (I == 0 || P.Chat[I].Day != P.Chat[I - 1].Day ? 26 : 0); if (Used + H > Room) break; Used += H; First = I; }
		float TY = Y + 10;
		for (int32 I = First; I < P.Chat.Num(); I++)
		{
			const FCtBubble& B = P.Chat[I]; if (I == 0 || B.Day != P.Chat[I - 1].Day) { Write(FString::Printf(TEXT("Day %d"), B.Day), X + W / 2, TY + 2, 16, Dim, 0.5f); TY += 26; }
			float Most = 0; for (const FString& L : Text[I]) Most = FMath::Max(Most, Wide(L, 20, false)); const float BW = Most + 28, H = Text[I].Num() * 26 + 18, BX = B.bMine ? X + W - 16 - BW : X + 16; const FLinearColor Col = B.bMine ? FLinearColor(0.02f, 0.2f, 0.62f) : FLinearColor(0.085f, 0.088f, 0.1f);
			Block(BX + 4, TY, BW - 8, H, Col); Block(BX, TY + 4, 4, H - 8, Col); Block(BX + BW - 4, TY + 4, 4, H - 8, Col); for (int32 L = 0; L < Text[I].Num(); L++) Write(Text[I][L], BX + 14, TY + 9 + L * 26, 20, White, 0, false); TY += H + 8;
		}
		Y = Bottom;
	}
	if (P.Chart.Num() > 1)
	{
		Block(X, Y, W, 190, Shade); const bool bUp = P.Chart[P.Chart.Num() - 1] >= P.Chart[0]; Curve(P.Chart, X + 30, Y + 16, W - 60, 130, 4, bUp ? Green : Bad, P.ChartLine);
		Write(P.ChartFrom, X + 24, Y + 156, 18, Dim, 0, false); Write(P.ChartTo, X + W - 24, Y + 156, 18, Dim, 1, false); Y += 190;
	}
	// what goes under the list is measured first, and the list gets the space that is left
	const FString Tail = P.Rows.IsEmpty() ? FString() : P.Rows[C->Pick].Note; TArray<FString> Foot; Wrap(Tail, In, 20, Foot); const int32 Bright = Foot.Num(); Wrap(P.Note, In, 20, Foot);
	const bool bAmount = !P.Rows.IsEmpty() && P.Rows[C->Pick].bAmount; const bool bSteps = bAmount || (!P.Rows.IsEmpty() && P.Rows[C->Pick].Change); Foot.Add(FString(TEXT("Click or Enter choose")) + (bPhone ? bAmount ? TEXT("    A D or type    Q all") : TEXT("") : bAmount ? TEXT("    A D or type an amount    Q all, half") : !P.Rows.IsEmpty() && P.Rows[C->Pick].Change ? TEXT("    A D change    W S move") : TEXT("    W S move")) + (P.bForced ? TEXT("") : TEXT("    Esc back")));
	if (P.AllText.Len()) Foot.Insert(P.AllText, Foot.Num() - 1);
	const float FootH = Foot.Num() * 27 + 20 + (bSteps ? 48 : 0); const int32 N = P.Rows.Num(), Fits = FMath::Max(3, (int32)((Floor - Y - FootH - 12) / RowH)), Shown = FMath::Min(N, Fits); ListTop = FMath::Clamp(ListTop, FMath::Max(0, C->Pick - Shown + 1), FMath::Max(0, C->Pick)); const int32 First = ListTop = FMath::Clamp(ListTop, 0, N - Shown); // the list only moves when the pick would leave it
	Block(X, Y, W, Shown * RowH + 12, Shade);
	for (int32 I = 0; I < Shown; I++)
	{
		const FCtRow& R = P.Rows[First + I]; const float RY = Y + 6 + I * RowH; const bool bPick = First + I == C->Pick && !R.bText;
		if (!R.bText) Area(X, RY, W, RowH, First + I);
		if (bPick) Block(X, RY, W, RowH, FLinearColor(0.93f, 0.92f, 0.9f, 0.96f));
		const FLinearColor Ink = !R.bOn ? FLinearColor(0.36f, 0.35f, 0.34f) : bPick ? FLinearColor(0.02f, 0.02f, 0.02f) : R.bText ? FLinearColor(0.8f, 0.79f, 0.77f) : White, Tone = R.Tone > 0 ? Green : R.Tone < 0 ? Bad : Ink;
		const float Size = R.bText ? 20 : 24, VW = Wide(R.Value, Size, true), Room = In - VW - (R.Spark.Num() ? 130 : 0) - 16; float LS = Size; const float LW = Wide(R.Label, Size, !R.bText); if (LW > Room && Room > 60) LS = FMath::Max(13.f, Size * Room / LW);
		const float TY = RY + (R.Bar >= 0 ? 4 : 9); Write(R.Label, X + 24, TY + (Size - LS) * 0.6f, LS, R.bText && R.Bar < 0 && R.Value.IsEmpty() ? (R.Tone ? Tone : Dim) : Ink, 0, !R.bText); Write(R.Value, X + W - 24, TY, Size, R.bOn && !bPick ? Tone : Ink, 1);
		if (R.Spark.Num()) Curve(R.Spark, X + In - VW - 116, RY + 9, 110, RowH - 18, 2.5f, Tone);
		if (R.Bar >= 0) { Block(X + 24, RY + RowH - 8, In, 4, bPick ? FLinearColor(0.6f, 0.6f, 0.6f) : FLinearColor(0.14f, 0.14f, 0.15f)); Block(X + 24, RY + RowH - 8, In * FMath::Clamp(R.Bar, 0.f, 1.f), 4, R.Tone ? Tone : Amber); }
	}
	if (First > 0) Write(TEXT("more above"), X + W - 24, Y - 2, 14, Amber, 1); if (First + Shown < N) Write(TEXT("more below"), X + W - 24, Y + Shown * RowH - 6, 14, Amber, 1);
	Y += Shown * RowH + 12; Block(X, Y, W, FootH, FLinearColor(0.02f, 0.02f, 0.025f, 0.92f));
	for (int32 I = 0; I < Foot.Num(); I++) Write(Foot[I], X + 24, Y + 10 + I * 27, I == Foot.Num() - 1 ? 17 : 20, I == Foot.Num() - 1 ? Dim : I < Bright ? White : Amber, 0, false);
	if (bSteps)
	{
		const TCHAR* const Names[] = {TEXT("-"), TEXT("+"), TEXT("ALL")}; const int32 Ids[] = {FCtArea::Less, FCtArea::More, FCtArea::All}; const int32 Now = C->Under();
		for (int32 I = 0; I < (bAmount ? 3 : 2); I++) { const float BX = X + 24 + I * 92, BY = Y + FootH - 50; Block(BX, BY, 82, 38, Now == Ids[I] ? FLinearColor(0.93f, 0.92f, 0.9f) : FLinearColor(0.12f, 0.12f, 0.14f)); Write(Names[I], BX + 41, BY + 4, 24, Now == Ids[I] ? FLinearColor(0.02f, 0.02f, 0.02f) : White, 0.5f); Area(BX, BY, 82, 38, Ids[I]); }
	}
}
void ACtHUD::News(const ACtGameMode* Mode)
{
	float Y = 40; const float A = FMath::Clamp(Mode->NewsFor, 0.f, 1.f);
	for (const FCtLine& L : Mode->Headlines())
	{
		TArray<FString> Lines; Wrap(L.Text, 520, 21, Lines); const float H = Lines.Num() * 28 + 18; Block(36, Y, 6, H, (L.Tone < 0 ? Red : Green) * FLinearColor(1, 1, 1, A)); Block(42, Y, 552, H, FLinearColor(0, 0, 0, 0.72f * A));
		for (int32 I = 0; I < Lines.Num(); I++) Write(Lines[I], 58, Y + 9 + I * 28, 21, White * FLinearColor(1, 1, 1, A), 0, false); Y += H + 8;
	}
}
/** Money made or lost, streaks and new ranks: they jump up, rise and fade. */
void ACtHUD::Pops(const ACtGameMode* Mode, float X)
{
	float Y = 330;
	for (int32 I = Mode->Pops.Num() - 1; I >= 0; I--)
	{
		const FCtPop& P = Mode->Pops[I]; const float Life = P.bBig ? 3.2f : 2.4f, In = FMath::Clamp(P.Age / 0.14f, 0.f, 1.f), Size = (P.bBig ? 84.f : 46.f) * (1.35f - 0.35f * In);
		FLinearColor C = P.bBig ? Amber : P.Tone < 0 ? Bad : Green; C.A = In * FMath::Clamp((Life - P.Age) / 0.5f, 0.f, 1.f); const float TW = Wide(P.Text, Size, true) + 44;
		Block(X - TW / 2, Y - P.Age * 16 - 4, TW, Size * 1.3f, FLinearColor(0.008f, 0.008f, 0.01f, 0.62f * C.A)); Write(P.Text, X, Y - P.Age * 16, Size, C, 0.5f); Y += Size * 1.3f + 14;
	}
}
void ACtHUD::RideScreen(const ACtGameMode* Mode, float W)
{
	const Ct::State& R = Mode->Rules; const float A = FMath::Clamp(Mode->RideLeft() / 0.5f, 0.f, 1.f); const auto Fade = [A](FLinearColor C) { C.A *= A; return C; };
	Block(0, 0, W, 1080, FLinearColor(0.012f, 0.012f, 0.016f, A)); Block(W / 2 - 360, 690, 720, 4, Fade(FLinearColor(0.2f, 0.2f, 0.22f)));
	for (int32 I = 0; I < R.Stops(); I++) { const float X = W / 2 - 360 + 720.f * I / (R.Stops() - 1); const bool bHere = I == R.At; Block(X - (bHere ? 13 : 7), 692 - (bHere ? 13 : 7), bHere ? 26 : 14, bHere ? 26 : 14, Fade(bHere ? Red : Dim)); }
	Write(UTF8_TO_TCHAR(Ct::Places[R.At].Name), W / 2, 440, 100, Fade(White), 0.5f); Write(Mode->bLayLow ? FString::Printf(TEXT("Lying low.  Day %d of %d"), R.Day, R.Days) : FString::Printf(TEXT("Day %d of %d"), R.Day, R.Days), W / 2, 590, 34, Fade(Amber), 0.5f, false);
	if (!R.Classic) Write(FString(UTF8_TO_TCHAR(Ct::Crews[Ct::State::CrewAt(R.At)].Name)) + TEXT(" turf"), W / 2, 740, 26, Fade(Dim), 0.5f, false);
}

void ACtHUD::DrawHUD()
{
	Super::DrawHUD();
	const ACtGameMode* Mode = GetWorld()->GetAuthGameMode<ACtGameMode>(); const ACtController* C = Cast<ACtController>(PlayerOwner); const APawn* Me = PlayerOwner ? PlayerOwner->GetPawn() : nullptr;
	if (!Mode || !Mode->City || !C || !Me || !Canvas) return;
	K = Canvas->SizeY / 1080.f; const float W = Canvas->SizeX / K, Right = W - 40; const Ct::State& R = Mode->Rules;
	if (Mode->Prefs() && Mode->Prefs()->bFps) { const float Dt = (float)FApp::GetDeltaTime(); if (Dt > 0) Fps += (1 / Dt - Fps) * FMath::Min(1.f, Dt * 3); Write(FString::FromInt(FMath::RoundToInt32(Fps)) + TEXT(" fps"), 12, 8, 22, Amber); }
	if (Mode->BannerFor > 0) { Block(0, 0, W, 1080, FLinearColor(0, 0, 0, 0.45f)); Block(0, 440, W, 190, FLinearColor(0, 0, 0, 0.6f)); Write(Mode->Banner, W / 2, 465, 120, Red, 0.5f); return; }
	if (Mode->RideLeft() > 0.5f) { RideScreen(Mode, W); return; }
	if (C->bMenu && C->Page.bFull) { Menu(C); return; }
	if (!C->bMenu) Map(Mode, Me);
	struct FStat { FString Text; float Size; FLinearColor Color; }; TArray<FStat> Stats; const auto Line = [&](const FString& T, float Size, const FLinearColor& Col) { Stats.Add(FStat{T, Size, Col}); };
	if (CashShown < 0 || FMath::Abs(CashShown - (double)R.Cash) < 2) CashShown = (double)R.Cash; else CashShown += (R.Cash - CashShown) * FMath::Min(1.0, FApp::GetDeltaTime() * 7.0);
	Line(Usd((int64)CashShown), 42, Green);
	if (R.Bank > 0) Line(TEXT("Bank ") + Usd(R.Bank), 24, FLinearColor(0.45f, 0.7f, 1));
	if (R.Debt > 0) Line(TEXT("Debt ") + Usd(R.Debt), 24, Bad);
	Line(FString::Printf(TEXT("%s   %02d:%02d"), R.Day >= R.Days ? TEXT("Last day") : *FString::Printf(TEXT("Day %d of %d"), R.Day, R.Days), (int32)Mode->Sky->Hour, (int32)(FMath::Frac(Mode->Sky->Hour) * 60)), 22, White);
	Line(FString::Printf(TEXT("Pockets %d/%d"), R.Used(), R.Capacity()), 22, R.Free() ? White : Amber);
	if (!R.Classic) { Line(FString::Printf(TEXT("Energy %d/%d"), R.Energy, R.MaxEnergy()), 22, R.Energy ? White : Dim); if (R.Heat >= 1) Line(FString::Printf(TEXT("Heat %d"), FMath::RoundToInt32(R.Heat)), 22, R.Heat > 60 ? Bad : R.Heat > 30 ? Amber : White); }
	float Y = 34, Most = 0, High = 0; for (const FStat& T : Stats) { Most = FMath::Max(Most, Wide(T.Text, T.Size, true)); High += T.Size + 8; }
	Block(Right - Most - 18, Y - 8, Most + 36, High + 18, FLinearColor(0.008f, 0.008f, 0.01f, 0.6f)); // a dark panel, so it reads against a bright sky
	for (const FStat& T : Stats) { Write(T.Text, Right, Y, T.Size, T.Color, 1); Y += T.Size + 8; }
	Y += 22;
	if (const int64 Next = ACtGameMode::NextRank(R.Net()))   // how far to the next rank
	{
		const float BarW = 300, X0 = Right + 18 - BarW; const int64 Net = R.Net(); Block(X0, Y, BarW, 62, FLinearColor(0.008f, 0.008f, 0.01f, 0.6f));
		Write(UTF8_TO_TCHAR(Ct::State::Rank(Net).c_str()), X0 + 14, Y + 8, 20, White); Write(Net <= 0 ? Usd(1 - Net) + TEXT(" to break even") : Usd(Net) + TEXT(" of ") + Usd(Next), X0 + BarW - 14, Y + 8, 18, Dim, 1);
		const float Part = Net <= 0 ? FMath::Clamp(1 + (float)Net / 6000.f, 0.f, 1.f) : FMath::Clamp((float)((double)Net / Next), 0.f, 1.f); Block(X0 + 14, Y + 42, BarW - 28, 8, FLinearColor(0.12f, 0.12f, 0.13f)); Block(X0 + 14, Y + 42, (BarW - 28) * Part, 8, Amber); Y += 74;
	}
	const float StarY = Y + 24;
	for (int32 I = 0; I < 5; I++) if (Mode->Stars() > 0) // stars, one kite-shaped triangle per point
	{
		const FVector2D O((Right - 20 - I * 42) * K, StarY * K); const float S = 17 * K; const FLinearColor Col = I < Mode->Stars() ? Amber : FLinearColor(0.1f, 0.1f, 0.1f, 0.7f);
		for (int32 T = 0; T < 5; T++) { const float A = -PI / 2 + T * 2 * PI / 5; const auto P = [&](float Ang, float Rad) { return O + FVector2D(FMath::Cos(Ang), FMath::Sin(Ang)) * Rad; }; FCanvasTriangleItem Tri(P(A, S), P(A + 2 * PI * 0.4f, S * 0.45f), P(A - 2 * PI * 0.4f, S * 0.45f), GWhiteTexture); Tri.SetColor(Col); Canvas->DrawItem(Tri); }
	}
	if (const ACtCar* Car = Cast<ACtCar>(Me)) { Write(FString::FromInt(FMath::RoundToInt32(FMath::Abs(Car->Speed()) * 0.02237f)), Right - 60, 970, 64, White, 1); Write(TEXT("mph"), Right, 1005, 24, Dim, 1); }
	if (const ACtCharacter* P = Cast<ACtCharacter>(Me)) if (P->bArmed)
	{
		Write(P->Reload > 0 ? TEXT("Reloading") : FString::Printf(TEXT("%d / 12"), P->Ammo), Right, 1000, 30, White, 1);
		const float X = W / 2, Mid = 540, G = P->bAim ? 6 : 13; Block(X - 1, Mid - 1, 2, 2, White); Block(X - G - 9, Mid - 1, 9, 2, White); Block(X + G, Mid - 1, 9, 2, White); Block(X - 1, Mid - G - 9, 2, 9, White); Block(X - 1, Mid + G, 2, 9, White);
	}
	if (C->bMenu) { Menu(C); Pops(Mode, C->Page.bPhone ? 500 : 1190); return; }
	Pops(Mode, W / 2);
	if (Mode->Stars() == 0) for (const FCtShown& S : Mode->City->Shown) // price tags in the smoke shop
	{
		const double D = FVector::Dist(S.At, Me->GetActorLocation()); if (D > 520) continue;
		const FVector P = Canvas->Project(S.At + FVector(0, 0, 46)); if (P.Z <= 0) continue;
		const int64 Price = R.Price(S.Good); const float A = (float)FMath::Clamp((520 - D) / 160, 0.0, 1.0); FLinearColor Ink = White, Cost = !Price ? Dim : Price < R.Lo(S.Good) ? Green : Price > R.Hi(S.Good) ? Bad : Amber; Ink.A = Cost.A = A;
		const float TagW = FMath::Max(Wide(UTF8_TO_TCHAR(R.Name(S.Good).c_str()), 19, true), 60.f) + 16; Block((float)P.X / K - TagW / 2, (float)P.Y / K - 26, TagW, 48, FLinearColor(0.015f, 0.015f, 0.02f, 0.82f * A));
		Write(UTF8_TO_TCHAR(R.Name(S.Good).c_str()), (float)P.X / K, (float)P.Y / K - 22, 19, Ink, 0.5f); Write(Price ? Usd(Price) : FString(TEXT("Sold out")), (float)P.X / K, (float)P.Y / K, 19, Cost, 0.5f);
	}
	if (const int32 New = Mode->Unread()) { const FString T = FString::Printf(TEXT("T  %d new %s"), New, New == 1 ? TEXT("text") : TEXT("texts")); const float TW = Wide(T, 22, true) + 28; Block(36, 1080 - 36 - 210 - 22 - 48, TW, 36, FLinearColor(0.02f, 0.2f, 0.62f, 0.85f)); Write(T, 50, 1080 - 36 - 210 - 22 - 43, 22, White); }
	if (Mode->NewsFor > 0) News(Mode);
	if (Mode->RideLeft() > 0) RideScreen(Mode, W);
	if (C->Prompt.Len()) Write(C->Prompt, W / 2, 900, 30, White, 0.5f);
	if (Mode->MessageFor > 0) Write(Mode->Message, W / 2, 960, 26, White, 0.5f, false);
}
