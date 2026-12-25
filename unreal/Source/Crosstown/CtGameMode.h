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
class UAudioComponent;
class USoundAttenuation;
class USoundBase;

/** A finished run. */
USTRUCT()
struct FCtScore
{
	GENERATED_BODY()
	UPROPERTY() int64 Net = 0;
	UPROPERTY() FString Rules;
	UPROPERTY() int32 Day = 0;
	UPROPERTY() bool bDead = false;
	UPROPERTY() int64 Daily = 0;
};
struct FCtLine { FString Text; int32 Tone = 0; }; // 1 good, -1 bad

UCLASS()
class CROSSTOWN_API UCtSave : public USaveGame
{
	GENERATED_BODY()
public:
	UPROPERTY() FString Rules;
	UPROPERTY() float Hour = 16.8f;
	UPROPERTY() TArray<FCtScore> Scores;
	UPROPERTY() TArray<int32> Known; // lab reactions, kept from run to run
	UPROPERTY() bool bSound = true;
	UPROPERTY() bool bHelped = false;
	UPROPERTY() float Volume = 1;
	UPROPERTY() float MouseSpeed = 1;
	UPROPERTY() float PadSpeed = 1;
	UPROPERTY() float Fov = 80;
	UPROPERTY() bool bInvert = false;
	UPROPERTY() bool bFps = false;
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
	/** 0 Modern, 1 Long haul, 2 Classic, 3 the daily run. */
	void StartRun(int32 Kind);
	void Ride(int32 To);
	void Arrived();
	void Finished();
	void SaveKnown();
	void ToggleSound();
	bool SoundOn() const { return Store && Store->bSound; }
	float Loud() const { return SoundOn() ? Store->Volume : 0; }
	UCtSave* Prefs() const { return Store; }
	bool HasPlayed();
	bool PlayedToday() const;
	int64 Best() const { return Store && Store->Scores.Num() ? Store->Scores[0].Net : 0; }
	const TArray<FCtScore>& Scores() const { return Store->Scores; }
	TArray<FCtLine> Headlines() const;
	/** Plays Content/City/Sounds/S_Name; at a place in the city if At is given. */
	void Play(const TCHAR* Name, const FVector* At = nullptr, float Volume = 1, float Pitch = 1);
	USoundBase* Sound(const FString& Name);
	USoundAttenuation* Near() const { return Falloff; }
	float RideLeft() const { return Riding; }
	void Say(const FString& Text, float Seconds = 5);

	Ct::State Rules;
	UPROPERTY() TObjectPtr<ACtCity> City;
	UPROPERTY() TObjectPtr<ACtSky> Sky;
	FString Message, Banner;   // Banner is the big WASTED or BUSTED text
	float MessageFor = 0, BannerFor = 0, NewsFor = 0;
	int32 LastPlace = 0; // where the last run ranks
	bool bLoaded = false, bLayLow = false;
private:
	void EnsureWorld();
	void LoadPlace(int32 Place);
	void Ambience(float Dt);
	/** Menus stop the street from hurting you. */
	bool Safe() const;
	void StartRide();
	void Traffic();
	void People();
	void Police();
	void GoTo(const TCHAR* Spot);
	void EndScene(bool bBusted);
	float Wanted = 0, LastSeen = 100, Arrest = 0, TrafficTimer = 0, PeopleTimer = 0, PoliceTimer = 0;
	float Riding = 0;
	bool bNight = false, bEnding = false, bMoved = true;
	UPROPERTY() TObjectPtr<UCtSave> Store;
	UPROPERTY() TMap<FString, TObjectPtr<USoundBase>> Sounds;
	UPROPERTY() TObjectPtr<USoundAttenuation> Falloff;
	UPROPERTY() TObjectPtr<UAudioComponent> Streets;
	UPROPERTY() TObjectPtr<UAudioComponent> Waves;
	UPROPERTY() TObjectPtr<UAudioComponent> Crickets;
	UPROPERTY() TArray<TObjectPtr<ACtNpc>> Keepers;
	UPROPERTY() TArray<TObjectPtr<ACtCar>> Cars;
	UPROPERTY() TArray<TObjectPtr<ACtNpc>> Walkers;
};
