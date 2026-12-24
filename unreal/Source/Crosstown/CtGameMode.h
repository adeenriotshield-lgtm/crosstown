// Runs the city: builds it, fills the streets, keeps the wanted level, and owns the trading rules and the save.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/SaveGame.h"
#include "Core/CtRules.h"
#include "CtGameMode.generated.h"

class ACtCity;
class ACtSky;
class ACtCar;
class ACtNpc;

UCLASS()
class CROSSTOWN_API UCtSave : public USaveGame
{
	GENERATED_BODY()
public:
	UPROPERTY() FString Rules;
	UPROPERTY() float Hour = 16.8f;
};

UCLASS()
class CROSSTOWN_API ACtGameMode : public AGameModeBase
{
	GENERATED_BODY()
public:
	ACtGameMode();
	virtual void StartPlay() override;
	virtual void RestartPlayer(AController* Player) override;
	virtual void Tick(float Dt) override;

	void Crime(float Amount);
	int32 Stars() const { return FMath::Clamp(FMath::FloorToInt32(Wanted), 0, 5); }
	void Seen() { LastSeen = 0; }
	void Arresting(float Dt);
	void Gunshot(const FVector& At);
	void HurtPlayer(float Damage);
	ACtCar* SpawnCar(const FString& Mesh, const FLinearColor& Paint, const FTransform& Where, uint8 Driver);
	void SaveGame();
	void NewRun();
	void Say(const FString& Text, float Seconds = 5);

	Ct::State Rules;
	UPROPERTY() TObjectPtr<ACtCity> City;
	UPROPERTY() TObjectPtr<ACtSky> Sky;
	FString Message, Banner;   // Banner is the big WASTED or BUSTED text
	float MessageFor = 0, BannerFor = 0;
private:
	void EnsureWorld();
	void Traffic();
	void People();
	void Police();
	void GoTo(const TCHAR* Spot);
	void EndScene(bool bBusted);
	float Wanted = 0, LastSeen = 100, Arrest = 0, TrafficTimer = 0, PeopleTimer = 0, PoliceTimer = 0;
	bool bNight = false, bEnding = false;
	UPROPERTY() TArray<TObjectPtr<ACtCar>> Cars;
	UPROPERTY() TArray<TObjectPtr<ACtNpc>> Walkers;
};
