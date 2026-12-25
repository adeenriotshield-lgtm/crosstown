// Bodies and small effects shared by the player and everyone else.
#pragma once
#include "CoreMinimal.h"

class ACharacter;
class AActor;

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
