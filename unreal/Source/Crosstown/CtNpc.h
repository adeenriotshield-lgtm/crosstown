// Everybody on foot who is not the player: passers-by, dealers and police.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "CtPeople.h"
#include "CtNpc.generated.h"

class ACtCity;

UCLASS()
class CROSSTOWN_API ACtNpc : public ACharacter
{
	GENERATED_BODY()
public:
	ACtNpc();
	virtual void Tick(float Dt) override;
	FCtHair Hair;
	void Setup(ACtCity* InCity, bool bInCop, bool bInStill);
	/** Walk round block I, J from its given corner. */
	void SetWalk(int32 I, int32 J, int32 InCorner);
	void Hurt(float Damage, const FVector& Push);
	void Scare(const FVector& From);
	bool IsAfraid() const { return Fear > 0; }
	/** Stop and face the player for a while. */
	void Listen(float Seconds) { Waiting = Seconds; }
	bool IsDead() const { return Life <= 0; }
	static FVector CornerOf(const ACtCity* City, int32 I, int32 J, int32 Corner);
	bool bCop = false, bStill = false, bComing = false; // bComing: a dealer on the way to the player
	float DeadFor = 0;
private:
	void CopThink(float Dt);
	UPROPERTY() TObjectPtr<ACtCity> City;
	float Life = 60, Fear = 0, ShotTimer = 1, Pace = 1, Waiting = 0;
	bool bAround = false; // sidestepping something in the way
	FVector FearFrom = FVector::ZeroVector;
	int32 BlockI = 3, BlockJ = 3, Corner = 0, Way = 1;
};
