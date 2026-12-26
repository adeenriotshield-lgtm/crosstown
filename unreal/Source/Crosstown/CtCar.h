// A drivable car. Four sprung wheels are traced against the road and push on a physics body, so it leans, slides and jumps.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "CtCar.generated.h"

class UStaticMesh;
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

	// Epic's City Sample Vehicles, if they are in Content/CitySampleVehicles. Without them every car is the hatchback.
	/** A model for traffic or for the kerb. Roll is 0 to 1; bShort asks for one that fits a tight space. */
	static FString Pick(float Roll, bool bParked, bool bShort = false);
	static FString Cop();
	static bool OwnPaint(const FString& Kind) { return Kind == TEXT("vehCar_vehicle12") || Kind == TEXT("vehCar_vehicle13"); } // taxi and police
	/** 0 body, 1 glass, 2 to 5 wheels: front left, front right, rear left, rear right. Null if the pack or the part is missing. */
	/** Gives a paint material of the pack a colour. */
	static void Spray(class UMaterialInstanceDynamic* Coat, const FLinearColor& Paint);
	static UStaticMesh* Part(const FString& Kind, int32 Which);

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
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> PackLight; // the lamps of the pack's cars are one material
	UPROPERTY() TObjectPtr<UStaticMeshComponent> Glass;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Bulbs; // two headlights behind the clear glass
	UPROPERTY() TObjectPtr<class UPointLightComponent> Beacon; // red and blue on a police roof
	bool bDark = false; float TailNow = -1;
	void Lights(float Dt);
	UPROPERTY() TObjectPtr<ACtCity> City;
	FVector Hub[4]; FVector Pivot[4]; // where each wheel turns, and where that point is inside the wheel's model
	float Radius[4] = {31.3f, 31.3f, 31.3f, 31.3f}, Nose = 205, Rear = -205, Half = 88, ArmLength = 620, SteerNow = 0, Spin = 0, HurtTimer = 0;
	int32 CrossI = 0, CrossJ = 0, Heading = 0, NextHeading = 0, Lane = 1, Stage = 0;
	bool bPicked = false; float WaitFor = 0;   // knows where to turn; how long it has given way
	bool WayClear(int32 NI, int32 NJ) const;
};
