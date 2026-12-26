#include "CtPeople.h"
#include "Animation/AnimInstance.h"
#include "Animation/AnimSequenceBase.h"
#include "Components/PointLightComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/World.h"
#include "Camera/PlayerCameraManager.h"
#include "GameFramework/Character.h"
#include "Kismet/GameplayStatics.h"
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
	static TArray<int32> Seen;   // nobody who looks like one of the last few people
	if (bAny) { TArray<int32> Fresh; for (const int32 I : Fit) if (!Seen.Contains(I)) Fresh.Add(I); if (Fresh.Num()) Fit = Fresh; }
	const int32 Pick = Fit[FMath::RandRange(0, Fit.Num() - 1)]; if (bAny) { Seen.Add(Pick); if (Seen.Num() > 6) Seen.RemoveAt(0); }
	const FBody& B = F.Bodies[Pick];
	M->EmptyOverrideMaterials(); // someone who changes clothes must not keep the old ones' textures
	M->SetSkeletalMeshAsset(LoadObject<USkeletalMesh>(nullptr, *B.Mesh)); M->SetRelativeScale3D(FVector(B.Size));
	if (UClass* A = F.Anim.IsEmpty() ? nullptr : LoadClass<UAnimInstance>(nullptr, *F.Anim)) M->SetAnimInstanceClass(A);
	// strangers wear the same clothes dyed other colours, the ones people really buy, and no two are quite the same height
	static const FLinearColor Tops[] = { {0.62f, 0.6f, 0.56f}, {0.02f, 0.02f, 0.022f}, {0.13f, 0.13f, 0.135f}, {0.02f, 0.035f, 0.09f}, {0.3f, 0.29f, 0.27f}, {0.07f, 0.08f, 0.04f}, {0.16f, 0.018f, 0.025f}, {0.36f, 0.24f, 0.13f}, {0.2f, 0.32f, 0.48f}, {0.42f, 0.24f, 0.05f}, {0.03f, 0.12f, 0.11f}, {0.3f, 0.15f, 0.14f}, {0.09f, 0.045f, 0.025f}, {0.4f, 0.05f, 0.03f} };
	static const FLinearColor Legs[] = { {0.018f, 0.018f, 0.02f}, {0.025f, 0.04f, 0.085f}, {0.1f, 0.16f, 0.26f}, {0.3f, 0.22f, 0.13f}, {0.08f, 0.08f, 0.082f}, {0.05f, 0.052f, 0.03f} };
	FLinearColor Top(1, 1, 1, 0), Leg(1, 1, 1, 0);
	if (bAny && FMath::FRand() < 0.8f) { Top = Tops[FMath::RandRange(0, UE_ARRAY_COUNT(Tops) - 1)] * FMath::FRandRange(0.8f, 1.2f); Top.A = 1; }
	if (bAny && FMath::FRand() < 0.6f) { Leg = Legs[FMath::RandRange(0, UE_ARRAY_COUNT(Legs) - 1)] * FMath::FRandRange(0.8f, 1.2f); Leg.A = 1; }
	// jackets and suits come in sober colours, and a suit's trousers match
	static const FLinearColor Coats[] = { {0.018f, 0.018f, 0.02f}, {0.05f, 0.05f, 0.054f}, {0.016f, 0.024f, 0.055f}, {0.045f, 0.05f, 0.028f}, {0.065f, 0.014f, 0.018f}, {0.2f, 0.13f, 0.075f}, {0.07f, 0.038f, 0.022f}, {0.13f, 0.13f, 0.135f} };
	const bool bSuit = B.Name.StartsWith(TEXT("Office")), bCoat = bSuit || B.Name.StartsWith(TEXT("Suit")) || B.Name.StartsWith(TEXT("Jacket")) || B.Name.StartsWith(TEXT("Denim")) || B.Name.StartsWith(TEXT("Fro"));
	if (bAny && bCoat && Top.A > 0) { Top = Coats[FMath::RandRange(0, UE_ARRAY_COUNT(Coats) - 1)] * FMath::FRandRange(0.85f, 1.15f); Top.A = 1; }
	if (bAny && bSuit) Leg = Top;
	if (bAny) M->SetRelativeScale3D(FVector(B.Size * FMath::FRandRange(0.96f, 1.03f)));
	for (int32 I = 0; I < M->GetNumMaterials(); I++) if (UMaterialInstanceDynamic* D = M->CreateDynamicMaterialInstance(I)) { D->SetVectorParameterValue(TEXT("Paint"), Top); D->SetVectorParameterValue(TEXT("Trousers"), Leg); }
}
void FCtHair::Tick(ACharacter* Who, float Dt)
{
	USkeletalMeshComponent* M = Who->GetMesh(); if (!M || !M->GetSkeletalMeshAsset()) return;
	if (Body != M->GetSkeletalMeshAsset())
	{
		Body = M->GetSkeletalMeshAsset(); Hair.Reset(); bOn = false;
		for (int32 I = 0; I < M->GetNumMaterials(); I++) if (UMaterialInstanceDynamic* D = Cast<UMaterialInstanceDynamic>(M->GetMaterial(I))) if (D->Parent && (D->Parent->GetName().Contains(TEXT("opacity")) || D->Parent->GetName().Contains(TEXT("Hair_")))) Hair.Add(D);
	}
	const APlayerCameraManager* Eye = UGameplayStatics::GetPlayerCameraManager(Who, 0);
	if (Hair.IsEmpty() || !Eye || Dt <= 0) return;
	const FVector Ahead = Who->GetActorForwardVector(), Head = M->GetSocketLocation(TEXT("head")) - Ahead * 12 - FVector(0, 0, 4); // the back of the head, so turning swings it too
	if (FVector::DistSquared(Eye->GetCameraLocation(), Head) > 2500.0 * 2500.0) { bOn = false; return; }
	if (!bOn || FVector::DistSquared(At, Head) > 150.0 * 150.0) { bOn = true; At = Head; Speed = FVector::ZeroVector; Last = Head; }
	const FVector Going = ((Head - Last) / Dt).GetClampedToMaxSize(1200); const FVector From = Last; Last = Head;
	const int32 Steps = FMath::Clamp(FMath::CeilToInt32(Dt / 0.008f), 1, 12); const float H = FMath::Min(Dt, 0.1f) / Steps;
	for (int32 I = 1; I <= Steps; I++)
	{	// pulled to the head, slowed by it a little, and held back by the air
		const FVector Here = FMath::Lerp(From, Head, (double)I / Steps); Speed += ((Here - At) * 170 - (Speed - Going) * 9 - Going * 1.9) * H; At += Speed * H;
	}
	FVector Sway = (At - Head).GetClampedToMaxSize(9); const double Front = FVector::DotProduct(Sway, Ahead); if (Front > 2.5) Sway = Sway - Ahead * (Front - 2.5); // not through the neck
	Sway.Z = FMath::Clamp(Sway.Z * 0.6 + Sway.Size2D() * 0.18, -1.0, 4.0); // what swings out also rises
	for (const TWeakObjectPtr<UMaterialInstanceDynamic>& D : Hair) if (D.IsValid()) D->SetVectorParameterValue(TEXT("Sway"), FLinearColor((float)Sway.X, (float)Sway.Y, (float)Sway.Z, 0));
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
