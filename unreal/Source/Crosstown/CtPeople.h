// Bodies and small effects shared by the player and everyone else.
#pragma once
#include "CoreMinimal.h"

class ACharacter;
class UMaterialInstanceDynamic;
class AActor;

/** Hair that trails behind, bounces and settles. It hangs from the head on a spring. */
struct FCtHair
{
	TArray<TWeakObjectPtr<UMaterialInstanceDynamic>> Hair; const void* Body = nullptr;
	FVector At = FVector::ZeroVector, Speed = FVector::ZeroVector, Last = FVector::ZeroVector; bool bOn = false;
	/** Once a picture. Costs next to nothing for people who are far away. */
	void Tick(ACharacter* Who, float Dt);
};

struct FCtPeople
{
	/** Where a body stands inside its capsule. Walking keeps the capsule about 2 cm off the ground. */
	inline static const FVector Feet = FVector(0, 0, -92);
	/** Gives a character a body by name, such as Player or Officer, with its walk and run animation. Nobody named means anybody, in clothes of any colour. */
	static void Dress(ACharacter* Who, const FString& Name = FString());
	static void Punch(ACharacter* Who);
	/** A short gun flash. */
	static void Flash(AActor* Who, const FVector& At);
};
