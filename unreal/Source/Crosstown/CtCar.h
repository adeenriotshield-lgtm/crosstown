// A drivable car. Four sprung wheels are traced against the road and push on a physics body, so it leans, slides and jumps.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "CtCar.generated.h"

class UStaticMeshComponent;
class USpringArmComponent;
class UCameraComponent;
class USpotLightComponent;
class ACtCity;
class UAudioComponent;

UENUM()
enum class ECtDriver : uint8 { Empty, Player, Traffic, Police };

UCLASS()
class CROSSTOWN_API ACtCar : public APawn
{
	GENERATED_BODY()
public:
	ACtCar();
	virtual void Tick(float Dt) override;
	void Setup(ACtCity* InCity, const FString& Mesh, const FLinearColor& Paint, ECtDriver InDriver);
	/** Puts a driven car on the road leaving junction I, J with heading D (0 east, 1 south, 2 west, 3 north). */
	void SetRoute(int32 I, int32 J, int32 D, int32 InLane);
	void Hurt(float Damage);
	float Speed() const; // cm/s, forwards
	void SetNight(bool bNight);

	ECtDriver Driver = ECtDriver::Empty;
	float Throttle = 0, Steer = 0; // -1 to 1
	bool bHandbrake = false;
	float Health = 100;
	FString Kind; FLinearColor Colour = FLinearColor(1, 1, 1);
	float StuckFor = 0;
	bool bCopsOut = false;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> Body;
	UPROPERTY() TObjectPtr<USpringArmComponent> Arm;
public:
	void SetZoom(float Z);
	UPROPERTY() TObjectPtr<UCameraComponent> Camera;
private:
	void Physics(float Dt);
	void Drive(float Dt);
	void HitPeople();
	void Noise(float Dt);
	UAudioComponent* Loop(const TCHAR* Name);
	UPROPERTY() TObjectPtr<UAudioComponent> Motor;
	UPROPERTY() TObjectPtr<UAudioComponent> Skid;
	UPROPERTY() TObjectPtr<UAudioComponent> Siren;
	float SlipNow = 0, Age = 0; FVector LastV = FVector::ZeroVector;
	void SteerTo(const FVector2D& P, float Want);
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Wheels;
	UPROPERTY() TArray<TObjectPtr<USpotLightComponent>> Beams;
	UPROPERTY() TObjectPtr<class UPointLightComponent> Tail; // the red glow on the road behind
	UPROPERTY() TObjectPtr<class UMaterialInstanceDynamic> TailGlass;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> HeadGlass;
	bool bDark = false; float TailNow = -1;
	void Lights(float Dt);
	UPROPERTY() TObjectPtr<ACtCity> City;
	float Track = 80, Base = 138, WheelRadius = 34.5f, SteerNow = 0, Spin = 0, HurtTimer = 0;
	int32 CrossI = 0, CrossJ = 0, Heading = 0, NextHeading = 0, Lane = 1, Stage = 0;
};
