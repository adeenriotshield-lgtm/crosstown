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
	/** Align: 0 left, 0.5 centre, 1 right. Sizes are for a 1080 line screen and scale with it. */
	void Write(const FString& Text, float X, float Y, float Size, const FLinearColor& Color, float Align = 0, bool bBold = true);
	void Block(float X, float Y, float W, float H, const FLinearColor& Color);
	void Map(const class ACtGameMode* Mode, const APawn* Me);
	void Menu(const class ACtController* C);
	float K = 1;
};
