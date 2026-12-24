#include "CtPeople.h"
#include "Animation/AnimInstance.h"
#include "Animation/AnimSequenceBase.h"
#include "Components/PointLightComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/World.h"
#include "GameFramework/Character.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "TimerManager.h"

namespace
{
	struct FFound { bool bRead = false; TArray<FString> Bodies; FString Anim, Punch; };
	const FFound& Found()
	{
		static FFound F;
		if (F.bRead) return F;
		F.bRead = true;
		FString Text; TSharedPtr<FJsonObject> J;
		if (FFileHelper::LoadFileToString(Text, *(FPaths::ProjectContentDir() / TEXT("Data/characters.json"))) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), J) && J.IsValid())
		{
			for (const TSharedPtr<FJsonValue>& V : J->GetArrayField(TEXT("bodies"))) F.Bodies.Add(V->AsString());
			F.Anim = J->GetStringField(TEXT("anim")); F.Punch = J->GetStringField(TEXT("punch"));
		}
		return F;
	}
}

void FCtPeople::Dress(ACharacter* Who, const FLinearColor& Clothes, int32 Body)
{
	const FFound& F = Found();
	USkeletalMeshComponent* M = Who->GetMesh();
	M->SetRelativeLocationAndRotation(FVector(0, 0, -91), FRotator(0, -90, 0));
	if (F.Bodies.IsEmpty()) return;
	M->SetSkeletalMeshAsset(LoadObject<USkeletalMesh>(nullptr, *F.Bodies[Body < 0 ? FMath::RandRange(0, F.Bodies.Num() - 1) : Body % F.Bodies.Num()]));
	if (UClass* A = F.Anim.IsEmpty() ? nullptr : LoadClass<UAnimInstance>(nullptr, *F.Anim)) M->SetAnimInstanceClass(A);
	for (int32 I = 0; I < M->GetNumMaterials(); I++) if (UMaterialInstanceDynamic* D = M->CreateDynamicMaterialInstance(I))
		for (const TCHAR* Name : {TEXT("Paint Tint"), TEXT("Tint"), TEXT("BodyColor"), TEXT("Base Color Tint")}) D->SetVectorParameterValue(Name, Clothes); // names differ between engine versions; unknown ones are ignored
}
void FCtPeople::Punch(ACharacter* Who)
{
	const FString& P = Found().Punch;
	UAnimInstance* A = Who->GetMesh()->GetAnimInstance();
	if (UAnimSequenceBase* S = A && P.Len() ? LoadObject<UAnimSequenceBase>(nullptr, *P) : nullptr) A->PlaySlotAnimationAsDynamicMontage(S, TEXT("DefaultSlot"), 0.08f, 0.15f, 1.3f);
}
void FCtPeople::Flash(AActor* Who, const FVector& At)
{
	UPointLightComponent* L = NewObject<UPointLightComponent>(Who);
	L->SetIntensityUnits(ELightUnits::Candelas); L->SetIntensity(35); L->SetLightColor(FLinearColor(1, 0.7f, 0.35f)); L->SetAttenuationRadius(700); L->SetCastShadows(false);
	L->SetWorldLocation(At); L->RegisterComponent();
	FTimerHandle T; TWeakObjectPtr<UPointLightComponent> Weak(L);
	Who->GetWorldTimerManager().SetTimer(T, FTimerDelegate::CreateLambda([Weak]() { if (Weak.IsValid()) Weak->DestroyComponent(); }), 0.05f, false);
}
