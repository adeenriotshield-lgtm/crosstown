// The player on foot: walk, jog, sprint, crouch, jump, aim over the shoulder, shoot, punch.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "CtPeople.h"
#include "CtCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UStaticMeshComponent;

UCLASS()
class CROSSTOWN_API ACtCharacter : public ACharacter
{
	GENERATED_BODY()
public:
	ACtCharacter();
	virtual void BeginPlay() override;
	virtual void Tick(float Dt) override;
	FCtHair Hair;
	void Move(const FVector2D& Stick); // X right, Y forwards
	void Attack();
	bool bAim = false, bSprint = false, bWalk = false, bArmed = false;
	float Stamina = 1; // 0 to 1
	int32 Ammo = 12;
	float Reload = 0;
	UPROPERTY() TObjectPtr<USpringArmComponent> Arm;
	UPROPERTY() TObjectPtr<UCameraComponent> Camera;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> Gun;
private:
	float Cooldown = 0, Step = 0;
	bool bWinded = false;
};
