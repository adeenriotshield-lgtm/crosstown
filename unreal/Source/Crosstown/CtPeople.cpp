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
	struct FBody { FString Name, Mesh; FLinearColor Tint; float Size = 1; };
	struct FFound { bool bRead = false; TArray<FBody> Bodies; FString Anim, Punch; };
	const FFound& Found()
	{
		static FFound F;
		if (F.bRead) return F;
		F.bRead = true;
		FString Text; TSharedPtr<FJsonObject> J;
		if (FFileHelper::LoadFileToString(Text, *(FPaths::ProjectContentDir() / TEXT("Data/characters.json"))) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), J) && J.IsValid())
		{
			for (const TSharedPtr<FJsonValue>& V : J->GetArrayField(TEXT("bodies")))
			{
				const TSharedPtr<FJsonObject> O = V->AsObject(); FBody B; B.Name = O->GetStringField(TEXT("name")); B.Mesh = O->GetStringField(TEXT("mesh")); B.Size = (float)O->GetNumberField(TEXT("size"));
				const TArray<TSharedPtr<FJsonValue>>& C = O->GetArrayField(TEXT("tint")); B.Tint = FLinearColor((float)C[0]->AsNumber(), (float)C[1]->AsNumber(), (float)C[2]->AsNumber()); F.Bodies.Add(B);
			}
			F.Anim = J->GetStringField(TEXT("anim")); F.Punch = J->GetStringField(TEXT("punch"));
		}
		return F;
	}
}

void FCtPeople::Dress(ACharacter* Who, const FString& Name)
{
	const FFound& F = Found();
	USkeletalMeshComponent* M = Who->GetMesh();
	M->SetRelativeLocationAndRotation(Feet, FRotator(0, -90, 0));
	TArray<int32> Fit; const bool bAny = Name.IsEmpty();
	for (int32 I = 0; I < F.Bodies.Num(); I++) if (bAny ? F.Bodies[I].Name != TEXT("Player") && !F.Bodies[I].Name.StartsWith(TEXT("Officer")) : F.Bodies[I].Name.StartsWith(*Name)) Fit.Add(I);
	if (Fit.IsEmpty()) return;
	const FBody& B = F.Bodies[Fit[FMath::RandRange(0, Fit.Num() - 1)]];
	M->SetSkeletalMeshAsset(LoadObject<USkeletalMesh>(nullptr, *B.Mesh)); M->SetRelativeScale3D(FVector(B.Size));
	if (UClass* A = F.Anim.IsEmpty() ? nullptr : LoadClass<UAnimInstance>(nullptr, *F.Anim)) M->SetAnimInstanceClass(A);
	// strangers wear the same clothes in different, mostly quiet, colours
	const FLinearColor Clothes = bAny && FMath::FRand() < 0.75f ? FLinearColor::MakeFromHSV8((uint8)FMath::RandRange(0, 255), (uint8)FMath::RandRange(10, 170), (uint8)FMath::RandRange(40, 235)) : B.Tint;
	for (int32 I = 0; I < M->GetNumMaterials(); I++) if (UMaterialInstanceDynamic* D = M->CreateDynamicMaterialInstance(I)) D->SetVectorParameterValue(TEXT("Paint"), Clothes);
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
