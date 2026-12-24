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
#include "EngineUtils.h"
#include "Fonts/FontMeasure.h"
#include "Framework/Application/SlateApplication.h"
#include "Rendering/SlateRenderer.h"
#include "Styling/CoreStyle.h"

static const FLinearColor White(0.96f, 0.95f, 0.93f), Dim(0.62f, 0.6f, 0.58f), Red(0.8f, 0.05f, 0.05f), Amber(1, 0.6f, 0.1f), Green(0.25f, 0.75f, 0.35f), Shade(0.008f, 0.008f, 0.01f, 0.82f);
static FString Usd(int64 N) { return (N < 0 ? TEXT("-$") : TEXT("$")) + FText::AsNumber(FMath::Abs(N)).ToString(); }

void ACtHUD::Write(const FString& Text, float X, float Y, float Size, const FLinearColor& Color, float Align, bool bBold)
{
	const FSlateFontInfo Font = FCoreStyle::GetDefaultFontStyle(bBold ? "Bold" : "Regular", FMath::Max(8, FMath::RoundToInt32(Size * K * 0.75f)));
	const FVector2D Box(FSlateApplication::Get().GetRenderer()->GetFontMeasureService()->Measure(Text, Font));
	FCanvasTextItem T(FVector2D(X * K - Box.X * Align, Y * K), FText::FromString(Text), Font, Color);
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
	const float Yaw = FMath::DegreesToRadians(Me->GetActorRotation().Yaw); const FVector2D F(FMath::Cos(Yaw), FMath::Sin(Yaw)), R(-F.Y, F.X), O(CX * K, CY * K);
	FCanvasTriangleItem Arrow(O + F * 12 * K, O - F * 8 * K + R * 8 * K, O - F * 8 * K - R * 8 * K, GWhiteTexture); Arrow.SetColor(White); Canvas->DrawItem(Arrow);
	Block(X0, Y0 + H + 6, W, 10, FLinearColor(0, 0, 0, 0.7f)); Block(X0, Y0 + H + 6, W * Mode->Rules.Health / 100.f, 10, Mode->Rules.Health > 30 ? Green : Red);
	if (const ACtCharacter* C = Cast<ACtCharacter>(Me)) Block(X0, Y0 + H + 18, W * C->Stamina, 4, FLinearColor(0.3f, 0.6f, 0.9f));
}

void ACtHUD::Menu(const ACtController* C)
{
	const float X = 60, Y = 90, W = 640, RowH = 46; const int32 N = C->Rows.Num();
	Block(X, Y, W, 84, Red); Write(C->Title, X + 24, Y + 20, 38, White);
	Block(X, Y + 84, W, N * RowH + 16, Shade);
	for (int32 I = 0; I < N; I++)
	{
		const FCtRow& R = C->Rows[I]; const float RY = Y + 92 + I * RowH; const bool bPick = I == C->Pick;
		if (bPick) Block(X, RY, W, RowH, FLinearColor(0.93f, 0.92f, 0.9f, 0.96f));
		const FLinearColor Ink = !R.bOn ? Dim * FLinearColor(0.7f, 0.7f, 0.7f, 1) : bPick ? FLinearColor(0.02f, 0.02f, 0.02f) : White;
		Write(R.Label, X + 24, RY + 9, 25, Ink); Write(R.Value, X + W - 24, RY + 9, 25, Ink, 1);
	}
	float NY = Y + 84 + N * RowH + 16; TArray<FString> Words; C->Note.ParseIntoArray(Words, TEXT(" ")); FString Line; TArray<FString> Lines;
	for (const FString& T : Words) { if (Line.Len() + T.Len() > 54) { Lines.Add(Line); Line.Reset(); } Line += (Line.Len() ? TEXT(" ") : TEXT("")) + T; } if (Line.Len()) Lines.Add(Line);
	Lines.Add(TEXT("Enter choose    A D amount    Backspace back"));
	Block(X, NY, W, Lines.Num() * 30 + 20, FLinearColor(0.02f, 0.02f, 0.025f, 0.9f)); for (int32 I = 0; I < Lines.Num(); I++) Write(Lines[I], X + 24, NY + 10 + I * 30, 20, I == Lines.Num() - 1 ? Dim : White, 0, false);
}

void ACtHUD::DrawHUD()
{
	Super::DrawHUD();
	const ACtGameMode* Mode = GetWorld()->GetAuthGameMode<ACtGameMode>(); const ACtController* C = Cast<ACtController>(PlayerOwner); const APawn* Me = PlayerOwner ? PlayerOwner->GetPawn() : nullptr;
	if (!Mode || !Mode->City || !C || !Me || !Canvas) return;
	K = Canvas->SizeY / 1080.f; const float W = Canvas->SizeX / K, Right = W - 40; const Ct::State& R = Mode->Rules;
	if (Mode->BannerFor > 0) { Block(0, 0, W, 1080, FLinearColor(0, 0, 0, 0.45f)); Block(0, 440, W, 190, FLinearColor(0, 0, 0, 0.6f)); Write(Mode->Banner, W / 2, 465, 120, Red, 0.5f); return; }
	Map(Mode, Me);
	Write(Usd(R.Cash), Right, 34, 42, Green, 1);
	if (R.Debt > 0) Write(TEXT("Debt ") + Usd(R.Debt), Right, 88, 24, Red, 1);
	Write(FString::Printf(TEXT("Day %d of %d   %02d:%02d"), R.Day, R.Days, (int32)Mode->Sky->Hour, (int32)(FMath::Frac(Mode->Sky->Hour) * 60)), Right, 122, 22, White, 1);
	Write(FString::Printf(TEXT("Pockets %d/%d"), R.Used(), R.Coat), Right, 152, 22, White, 1);
	for (int32 I = 0; I < 5; I++) if (Mode->Stars() > 0) // stars, one kite-shaped triangle per point
	{
		const FVector2D O((Right - 20 - I * 42) * K, 205 * K); const float S = 17 * K; const FLinearColor Col = I < Mode->Stars() ? Amber : FLinearColor(0.1f, 0.1f, 0.1f, 0.7f);
		for (int32 T = 0; T < 5; T++) { const float A = -PI / 2 + T * 2 * PI / 5; const auto P = [&](float Ang, float Rad) { return O + FVector2D(FMath::Cos(Ang), FMath::Sin(Ang)) * Rad; }; FCanvasTriangleItem Tri(P(A, S), P(A + 2 * PI * 0.4f, S * 0.45f), P(A - 2 * PI * 0.4f, S * 0.45f), GWhiteTexture); Tri.SetColor(Col); Canvas->DrawItem(Tri); }
	}
	if (const ACtCar* Car = Cast<ACtCar>(Me)) { Write(FString::FromInt(FMath::RoundToInt32(FMath::Abs(Car->Speed()) * 0.02237f)), Right - 60, 970, 64, White, 1); Write(TEXT("mph"), Right, 1005, 24, Dim, 1); }
	if (const ACtCharacter* P = Cast<ACtCharacter>(Me)) if (P->bArmed)
	{
		Write(P->Reload > 0 ? TEXT("Reloading") : FString::Printf(TEXT("%d / 12"), P->Ammo), Right, 1000, 30, White, 1);
		const float X = W / 2, Y = 540, G = P->bAim ? 6 : 13; Block(X - 1, Y - 1, 2, 2, White); Block(X - G - 9, Y - 1, 9, 2, White); Block(X + G, Y - 1, 9, 2, White); Block(X - 1, Y - G - 9, 2, 9, White); Block(X - 1, Y + G, 2, 9, White);
	}
	if (C->bMenu) { Menu(C); return; }
	if (C->Prompt.Len()) Write(C->Prompt, W / 2, 900, 30, White, 0.5f);
	if (Mode->MessageFor > 0) Write(Mode->Message, W / 2, 960, 26, White, 0.5f, false);
}
