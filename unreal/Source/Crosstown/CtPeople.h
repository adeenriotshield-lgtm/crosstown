// Bodies and small effects shared by the player and everyone else.
#pragma once
#include "CoreMinimal.h"

class ACharacter;
class AActor;

struct FCtPeople
{
	/** Gives a character one of Unreal's mannequins (found by the setup script), its walk and run animation, and a clothes colour. */
	static void Dress(ACharacter* Who, const FLinearColor& Clothes, int32 Body = -1);
	static void Punch(ACharacter* Who);
	/** A short gun flash. */
	static void Flash(AActor* Who, const FVector& At);
};
