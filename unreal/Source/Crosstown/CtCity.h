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

struct FCtSpot { FString Kind, Name; FVector At = FVector::ZeroVector; };
struct FCtParked { FName Mesh; int32 Index = -1; FTransform Where; FLinearColor Paint; };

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
	bool FindParked(const FVector& P, float Range, FCtParked& Out) const;
	void TakeParked(const FCtParked& Car);
	void SetNight(float Night);

	Ct::Grid Grid;
	TArray<FCtSpot> Spots;
	float LimitX = 30000, LimitY = 25000;
	double Clock = 0;
	int32 Place = -1;
private:
	UInstancedStaticMeshComponent* Add(const FString& Mesh, const FString& Suffix, const TArray<FTransform>& Where, const TArray<FVector3f>& Tint, int32 Collide);
	UPROPERTY() TMap<FName, TObjectPtr<UInstancedStaticMeshComponent>> Placed;
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Lights; // signals: 3 colours for each of the 2 directions
	UPROPERTY() TArray<TObjectPtr<USpotLightComponent>> Lamps;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Markers;
	TArray<FVector> LampAt;
	float LampTimer = 0, NightNow = 0;
};
