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
	UPROPERTY() TArray<int64> Days; // what it was worth each morning, for later runs to race against
};
/** One text on the phone. */
USTRUCT()
struct FCtText
{
	GENERATED_BODY()
	UPROPERTY() int32 Who = 0;       // a dealer's neighborhood, or 100 and up for the others
	UPROPERTY() int32 Day = 0;
	UPROPERTY() bool bMine = false;
	UPROPERTY() bool bNew = false;
	UPROPERTY() FString Text;
};
/** People in the phone who are not dealers. */
namespace ECtWho { enum { Shark = 100, Crew = 101, Tips = 102, Work = 103 }; }
struct FCtPop { FString Text; int32 Tone = 0; float Age = 0; bool bBig = false; }; // floats up the screen and fades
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
	// the picture: 0 summer, 1 natural, 2 old film; strengths where 1 is normal; 0 TSR, 1 TAA, 2 FXAA, 3 none
	UPROPERTY() int32 Colour = 0;
	UPROPERTY() float Glow = 1;
	UPROPERTY() float Grain = 1;
	UPROPERTY() float Blur = 1;
	UPROPERTY() float Sharp = 1;
	UPROPERTY() bool bLens = true;
	UPROPERTY() int32 Smooth = 0;
	UPROPERTY() int32 Tuned = 0; // which set of recommended graphics this player last got
	UPROPERTY() TArray<FCtText> Texts;
	UPROPERTY() int32 TextDay = 0;    // the last day the phone buzzed for
	UPROPERTY() int64 TextRun = 0;    // and in which run
};

UCLASS()
class CROSSTOWN_API ACtGameMode : public AGameModeBase
{
	GENERATED_BODY()
public:
	const TArray<TObjectPtr<ACtCar>>& AllCars() const { return Cars; }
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
	bool ByRoad() const { return bByRoad; }
	float RideLeft() const { return Riding; }
	void Say(const FString& Text, float Seconds = 5);
	// the phone
	static FString WhoName(int32 Who);
	void Text(int32 Who, const FString& What, bool bMine = false);
	void ReadTexts(int32 Who);
	int32 Unread(int32 Who = -1) const;
	/** The day's messages: news you should act on, debts, jobs. */
	void MorningTexts();
	/** The dealer here walks over to the player. False if there is nobody free, or it is a bad moment. */
	bool CallDealer();
	ACtNpc* Runner() const { return Dealer; }
	/** Leaves town by road, car and all. Costs a day like any other trip. */
	void DriveTo(int32 To);
	FVector Way = FVector::ZeroVector; bool bWay = false; // the place marked on the map

	Ct::State Rules;
	UPROPERTY() TObjectPtr<ACtCity> City;
	UPROPERTY() TObjectPtr<ACtSky> Sky;
	FString Message, Banner;   // Banner is the big WASTED or BUSTED text
	float MessageFor = 0, BannerFor = 0, NewsFor = 0;
	int32 LastPlace = 0; // where the last run ranks
	int64 OldBest = 0;   // the record for these rules before the last run ended
	// the pull of one more day: streaks, ranks and the race against your best run
	int32 Streak = 0; TArray<FCtPop> Pops;
	void Pop(const FString& Text, int32 Tone, bool bBig = false);
	/** After every sale. */
	void Sold(int64 Gain, bool bRecord);
	/** The net worth at which the next rank starts, or 0 at the top. */
	static int64 NextRank(int64 Net);
	/** How far ahead of the best run by these rules this one is today. False if there is none to race. */
	bool Ahead(int64& By) const;
	FString RulesName() const;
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
	float Riding = 0; int64 TopNet = 0;
	bool bNight = false, bEnding = false, bMoved = true, bByRoad = false, bArriving = false;
	FString RoadCar; FLinearColor RoadPaint; float RoadHealth = 100;
	void ArriveByRoad();
	bool HiddenPlace(FVector& At, float Most);
	UPROPERTY() TObjectPtr<ACtNpc> Dealer;
	float DealerFor = 0, DealerLost = 0;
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
