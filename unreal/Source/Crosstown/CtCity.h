// One neighborhood: builds every street, building and lamp from Content/Data/place0 to place7.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Core/CtRoads.h"
#include "CtCity.generated.h"

class UInstancedStaticMeshComponent;
class UMaterialInstanceDynamic;
class USpotLightComponent;
class UStaticMeshComponent;

struct FCtSpot { FString Kind, Name; FVector At = FVector::ZeroVector, Keeper = FVector::ZeroVector; float Facing = 0; bool bShop = false; }; // Keeper: where the shopkeeper stands
struct FCtExit { FVector At = FVector::ZeroVector, Out = FVector::ZeroVector; };                      // a road out of the neighborhood
struct FCtShown { int32 Good = 0; FVector Stand = FVector::ZeroVector, At = FVector::ZeroVector; };   // goods on display in the smoke shop
struct FCtParked { FString Mesh; int32 Index = -1; FTransform Where; FLinearColor Paint; };

UCLASS()
class CROSSTOWN_API ACtCity : public AActor
{
	GENERATED_BODY()
public:
	ACtCity();
	virtual void Tick(float Dt) override;
	bool Build(int32 InPlace);
	bool HasBeach() const { return Place == 4 || Place == 5; }
	bool HasWater() const { return HasBeach() || Place == 7; }
	const FCtSpot* Spot(const FString& Kind) const;
	/** The closest spot a player at P can use, or null. */
	const FCtSpot* SpotNear(const FVector& P, float Range = 260) const;
	const FCtShown* ShownNear(const FVector& P, float Range = 75) const;
	/** The exit somebody at P has driven or walked through, or null. */
	const FCtExit* ExitAt(const FVector& P) const;
	bool FindParked(const FVector& P, float Range, FCtParked& Out) const;
	void TakeParked(const FCtParked& Car);
	/** Where to stand on the pavement to look into the Nth closest shop window, for the self-test. */
	bool ShopWindow(const FVector& P, int32 Nth, FVector& Stand, FVector& Glass) const;
	void SetNight(float Night);

	Ct::Grid Grid;
	TArray<FCtSpot> Spots;
	TArray<FCtExit> Exits;
	TArray<FCtShown> Shown;
	float LimitX = 30000, LimitY = 25000;
	double Clock = 0;
	int32 Place = -1;
private:
	UInstancedStaticMeshComponent* Add(const FString& Mesh, const FString& Suffix, const TArray<FTransform>& Where, const TArray<FVector3f>& Tint, int32 Collide);
	void Stand(const TArray<FTransform>& Where, const TArray<FVector3f>& Tint);
	struct FCtStanding { FString Kind; FTransform Where; FLinearColor Paint; int32 First = 0, Parts = 0; }; // a parked car from the City Sample pack: its parts are in StandParts
	TArray<FCtStanding> Standing;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> StandParts;
	UPROPERTY() TMap<FString, TObjectPtr<UMaterialInstanceDynamic>> Coats; // one paint for all the cars of a model and colour
	UPROPERTY() TMap<FName, TObjectPtr<UInstancedStaticMeshComponent>> Placed;
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Lights; // signals: 3 colours for each of the 2 directions
	UPROPERTY() TArray<TObjectPtr<USpotLightComponent>> Lamps;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Markers;
	TArray<FVector> LampAt;
	float LampTimer = 0, NightNow = 0;
};
