// Reads the keyboard, mouse and gamepad, moves the player or the car, and runs the menus.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/PlayerController.h"
#include "CtController.generated.h"

class ACtCar;
class ACtCharacter;
class ACtGameMode;

struct FCtRow { FString Label, Value; TFunction<void()> Go; TFunction<void(int32)> Change; bool bOn = true; };

UCLASS()
class CROSSTOWN_API ACtController : public APlayerController
{
	GENERATED_BODY()
public:
	virtual void BeginPlay() override;
	virtual void PlayerTick(float Dt) override;
	void CloseMenu();
	void LeaveCar(bool bForce);
	bool InCar() const;

	bool bFrozen = false, bMenu = false;
	FString Title, Note, Prompt;
	TArray<FCtRow> Rows;
	int32 Pick = 0;
private:
	ACtGameMode* Mode() const;
	bool Hit(const FKey& A, const FKey& B) const { return WasInputKeyJustPressed(A) || WasInputKeyJustPressed(B); }
	void Look(float Dt);
	void OnFoot(float Dt);
	void Driving(float Dt);
	void MenuKeys(float Dt);
	void EnterCar();
	void Use();
	void Open(const FString& InTitle, TArray<FCtRow>&& InRows, TFunction<void()> InBack = nullptr);
	void MenuTrade();
	void MenuGood(int32 G, bool bSell);
	void MenuMetro();
	void MenuPlatform();
	void MenuMoney(int32 Kind); // 0 deposit, 1 withdraw, 2 repay, 3 borrow
	void MenuDoctor();
	void MenuGuns();
	void MenuPause();
	void Ride(int32 To);
	TFunction<void()> Back;
	int64 Amount = 1;
	float HoldTimer = 0, LookIdle = 0;
	UPROPERTY() TObjectPtr<ACtCharacter> Walker; // the player's body while they are driving
};
