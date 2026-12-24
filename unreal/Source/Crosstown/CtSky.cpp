#include "CtSky.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/PostProcessComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/VolumetricCloudComponent.h"
#include "Materials/MaterialInterface.h"

ACtSky::ACtSky()
{
	PrimaryActorTick.bCanEverTick = true;
	RootComponent = CreateDefaultSubobject<USceneComponent>("Root");
	Sun = CreateDefaultSubobject<UDirectionalLightComponent>("Sun");
	Sun->SetupAttachment(RootComponent); Sun->SetMobility(EComponentMobility::Movable);
	Sun->SetIntensity(10); Sun->SetAtmosphereSunLight(true); Sun->SetAtmosphereSunLightIndex(0); Sun->LightSourceAngle = 0.55f;
	Moon = CreateDefaultSubobject<UDirectionalLightComponent>("Moon");
	Moon->SetupAttachment(RootComponent); Moon->SetMobility(EComponentMobility::Movable);
	Moon->SetIntensity(0.06f); Moon->SetLightColor(FLinearColor(0.62f, 0.74f, 1)); Moon->SetAtmosphereSunLight(true); Moon->SetAtmosphereSunLightIndex(1);
	CreateDefaultSubobject<USkyAtmosphereComponent>("Air")->SetupAttachment(RootComponent);
	UVolumetricCloudComponent* Clouds = CreateDefaultSubobject<UVolumetricCloudComponent>("Clouds");
	Clouds->SetupAttachment(RootComponent);
	Ambient = CreateDefaultSubobject<USkyLightComponent>("Ambient");
	Ambient->SetupAttachment(RootComponent); Ambient->SetMobility(EComponentMobility::Movable); Ambient->bRealTimeCapture = true;
	Fog = CreateDefaultSubobject<UExponentialHeightFogComponent>("Fog");
	Fog->SetupAttachment(RootComponent);
	Look = CreateDefaultSubobject<UPostProcessComponent>("Look");
	Look->SetupAttachment(RootComponent); Look->bUnbound = true;
	FPostProcessSettings& S = Look->Settings;
	S.bOverride_AutoExposureMinBrightness = true; S.AutoExposureMinBrightness = -2.f; // EV100
	S.bOverride_AutoExposureMaxBrightness = true; S.AutoExposureMaxBrightness = 3.f;
	S.bOverride_AutoExposureBias = true; S.AutoExposureBias = 0.4f;
	S.bOverride_BloomIntensity = true; S.BloomIntensity = 0.5f;
	S.bOverride_VignetteIntensity = true; S.VignetteIntensity = 0.3f;
	S.bOverride_MotionBlurAmount = true; S.MotionBlurAmount = 0.25f;
	S.bOverride_FilmSlope = true; S.FilmSlope = 0.92f;
	S.bOverride_ColorSaturation = true; S.ColorSaturation = FVector4(1.06, 1.06, 1.06, 1);
}
void ACtSky::BeginPlay()
{
	Super::BeginPlay();
	if (UVolumetricCloudComponent* C = FindComponentByClass<UVolumetricCloudComponent>())
		if (UMaterialInterface* M = LoadObject<UMaterialInterface>(nullptr, TEXT("/Engine/EngineSky/VolumetricClouds/m_SimpleVolumetricCloud_Inst"))) C->SetMaterial(M);
	Fog->SetFogDensity(0.012f); Fog->SetFogHeightFalloff(0.12f); Fog->SetVolumetricFog(true); Fog->SetVolumetricFogDistance(9000);
}
float ACtSky::Night() const { return FMath::SmoothStep(0.f, 1.f, (float)(0.06 - FMath::Sin((Hour - 6) / 12 * PI)) / 0.16f); }
void ACtSky::Tick(float Dt)
{
	Super::Tick(Dt);
	Hour = FMath::Fmod(Hour + Dt * 24 / (MinutesPerDay * 60), 24.f);
	const float Angle = (Hour - 6) / 12 * 180; // up in the east at 6, down in the west at 18, leaning south
	const FVector ToSun = FRotator(0, 0, 0).RotateVector(FVector(FMath::Cos(FMath::DegreesToRadians(Angle)), 0.45 * FMath::Max(0.25, FMath::Sin(FMath::DegreesToRadians(Angle))), FMath::Sin(FMath::DegreesToRadians(Angle)))).GetSafeNormal();
	Sun->SetWorldRotation((-ToSun).Rotation());
	Moon->SetWorldRotation(FRotator(-48, 130, 0));
	const float N = Night();
	Sun->SetVisibility(ToSun.Z > -0.08); Sun->SetCastShadows(ToSun.Z > 0);
	Moon->SetVisibility(N > 0.5f);
}
