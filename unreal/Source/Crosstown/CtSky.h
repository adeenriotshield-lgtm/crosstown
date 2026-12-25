// Sun, moon, clouds, fog and the camera look. One game day takes 24 minutes.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "CtSky.generated.h"

class UDirectionalLightComponent;
class USkyLightComponent;
class UPostProcessComponent;
class UExponentialHeightFogComponent;

UCLASS()
class CROSSTOWN_API ACtSky : public AActor
{
	GENERATED_BODY()
public:
	ACtSky();
	virtual void BeginPlay() override;
	virtual void Tick(float Dt) override;
	/** 0 in daylight, 1 at night. */
	float Night() const;
	UPROPERTY(EditAnywhere, Category = "Crosstown") float Hour = 16.8f;
	UPROPERTY(EditAnywhere, Category = "Crosstown") float MinutesPerDay = 24;
private:
	UPROPERTY() TObjectPtr<UDirectionalLightComponent> Sun;
	UPROPERTY() TObjectPtr<UDirectionalLightComponent> Moon;
	UPROPERTY() TObjectPtr<USkyLightComponent> Ambient;
	UPROPERTY() TObjectPtr<UExponentialHeightFogComponent> Fog;
	UPROPERTY() TObjectPtr<UPostProcessComponent> Look;
	void Grade(float Up); // colour, glow and lens for the sun's height in degrees
	int32 Smooth = -1; float Sharp = -1;
	UPROPERTY() TObjectPtr<class UStaticMeshComponent> Dome;
	UPROPERTY() TObjectPtr<class UMaterialInstanceDynamic> Photo;
};
