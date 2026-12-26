// Everything drawn over the game: minimap, health, cash, stars, prompts and menus.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "CtHUD.generated.h"

UCLASS()
class CROSSTOWN_API ACtHUD : public AHUD
{
	GENERATED_BODY()
public:
	virtual void DrawHUD() override;
private:
	int32 ListTop = 0; // first row of a long list that is on screen
	/** Align: 0 left, 0.5 centre, 1 right. Sizes are for a 1080 line screen and scale with it. */
	void Write(const FString& Text, float X, float Y, float Size, const FLinearColor& Color, float Align = 0, bool bBold = true);
	float Wide(const FString& Text, float Size, bool bBold) const;
	void Wrap(const FString& Text, float Width, float Size, TArray<FString>& Out) const;
	void Block(float X, float Y, float W, float H, const FLinearColor& Color);
	void Stroke(float X0, float Y0, float X1, float Y1, float Thick, const FLinearColor& Color);
	void Curve(const TArray<float>& V, float X, float Y, float W, float H, float Thick, const FLinearColor& Color, float Line = 0);
	void Map(const class ACtGameMode* Mode, const APawn* Me);
	void Menu(const class ACtController* C);
	void News(const class ACtGameMode* Mode);
	void Pops(const class ACtGameMode* Mode, float X);
	double CashShown = -1; // runs up or down to the real amount
	void RideScreen(const class ACtGameMode* Mode, float W);
	float K = 1, Fps = 60;
	/** Bebas Neue: capitals only, one weight. */
	struct FSlateFontInfo Style(float Size) const;
	mutable TSharedPtr<const struct FCompositeFont> Bebas;
	/** Unreal skips a text item that has no engine font, whatever style it carries. */
	UPROPERTY() TObjectPtr<class UFont> Face;
};
