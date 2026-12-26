#include "CtSky.h"
#include "CtGameMode.h"
#include "HAL/IConsoleManager.h"
#include "Engine/World.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/PostProcessComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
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
	Sun->SetEnableLightShaftBloom(true); Sun->BloomScale = 0.05f; Sun->BloomTint = FColor(255, 214, 160); Sun->SetVolumetricScatteringIntensity(1.6f);
	CreateDefaultSubobject<USkyAtmosphereComponent>("Air")->SetupAttachment(RootComponent);
	// photographed skies on a ball 10 km out, past the mountains
	Dome = CreateDefaultSubobject<UStaticMeshComponent>("Dome");
	Dome->SetupAttachment(RootComponent); Dome->SetMobility(EComponentMobility::Movable); Dome->SetCollisionEnabled(ECollisionEnabled::NoCollision); Dome->SetRelativeScale3D(FVector(20000));
	Dome->SetCastShadow(false); Dome->bAffectDynamicIndirectLighting = false; Dome->bAffectDistanceFieldLighting = false; Dome->bVisibleInRayTracing = false;
	Ambient = CreateDefaultSubobject<USkyLightComponent>("Ambient");
	Ambient->SetupAttachment(RootComponent); Ambient->SetMobility(EComponentMobility::Movable); Ambient->bRealTimeCapture = true;
	Fog = CreateDefaultSubobject<UExponentialHeightFogComponent>("Fog");
	Fog->SetupAttachment(RootComponent);
	Look = CreateDefaultSubobject<UPostProcessComponent>("Look");
	Look->SetupAttachment(RootComponent); Look->bUnbound = true;
	FPostProcessSettings& S = Look->Settings;
	S.bOverride_AutoExposureMinBrightness = true; S.AutoExposureMinBrightness = -2.f; // EV100
	S.bOverride_AutoExposureMaxBrightness = true; S.AutoExposureMaxBrightness = 3.f;
	S.bOverride_AutoExposureBias = true; S.AutoExposureBias = 0.15f;
	// pale walls in the sun and dark doorways both keep their detail
	S.bOverride_LocalExposureHighlightContrastScale = true; S.LocalExposureHighlightContrastScale = 0.8f;
	S.bOverride_LocalExposureShadowContrastScale = true; S.LocalExposureShadowContrastScale = 0.78f;
	S.bOverride_FilmSlope = true; S.FilmSlope = 0.86f; S.bOverride_FilmToe = true; S.FilmToe = 0.46f; S.bOverride_FilmShoulder = true; S.FilmShoulder = 0.28f;
	S.bOverride_FilmGrainIntensityShadows = true; S.FilmGrainIntensityShadows = 1; S.bOverride_FilmGrainIntensityMidtones = true; S.FilmGrainIntensityMidtones = 0.8f; S.bOverride_FilmGrainIntensityHighlights = true; S.FilmGrainIntensityHighlights = 0.35f;
	S.bOverride_BloomThreshold = true; S.BloomThreshold = -1; S.bOverride_LensFlareThreshold = true; S.LensFlareThreshold = 10;
	// Grade() fills these in as the day goes by
	S.bOverride_BloomIntensity = S.bOverride_VignetteIntensity = S.bOverride_MotionBlurAmount = S.bOverride_MotionBlurMax = S.bOverride_FilmGrainIntensity = S.bOverride_LensFlareIntensity = S.bOverride_SceneFringeIntensity = true;
	S.bOverride_WhiteTemp = S.bOverride_ColorSaturation = S.bOverride_ColorContrast = S.bOverride_ColorGainShadows = S.bOverride_ColorGainMidtones = S.bOverride_ColorGainHighlights = S.bOverride_ColorOffsetShadows = true;
}
void ACtSky::BeginPlay()
{
	Super::BeginPlay();
	Dome->SetStaticMesh(LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Sphere")));
	if (UMaterialInterface* M = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/City/Materials/M_SkyPhoto"))) { Photo = UMaterialInstanceDynamic::Create(M, this); Dome->SetMaterial(0, Photo); }
	Fog->SetVolumetricFogScatteringDistribution(0.6f); Fog->SetDirectionalInscatteringExponent(9); Fog->SetDirectionalInscatteringStartDistance(3000); Fog->SetFogHeightFalloff(0.08f); Fog->SetFogCutoffDistance(900000); Fog->SetVolumetricFog(true); Fog->SetVolumetricFogDistance(9000);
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
	Moon->SetVisibility(N > 0.5f); Grade(FMath::RadiansToDegrees(FMath::Asin((float)ToSun.Z)));
	if (Photo)
	{	// which photograph shows: day, sunset or dusk, then our own night. The picture turns so that its sun is where ours is
		const float Up = FMath::RadiansToDegrees(FMath::Asin((float)ToSun.Z)), Day = FMath::SmoothStep(8.f, 24.f, Up), Dusk = 1 - FMath::SmoothStep(-7.f, 1.f, Up), Dark = 1 - FMath::SmoothStep(-16.f, -4.f, Up);
		const float Power = Up > 0 ? FMath::Lerp(0.75f, 2.f, FMath::SmoothStep(0.f, 25.f, Up)) : FMath::Lerp(0.f, 0.75f, FMath::SmoothStep(-15.f, 0.f, Up));
		Photo->SetVectorParameterValue(TEXT("Mix"), FLinearColor(Day, FMath::Max(0.f, 1 - Day - Dusk), Dusk, Dark)); Photo->SetVectorParameterValue(TEXT("ToSun"), FLinearColor((float)ToSun.X, (float)ToSun.Y, (float)ToSun.Z, 0));
		Photo->SetScalarParameterValue(TEXT("Power"), Power); Photo->SetScalarParameterValue(TEXT("Turn"), 0.6f - (float)FMath::Atan2(ToSun.Y, ToSun.X) / (2 * PI) + 1);
	}
}
void ACtSky::Grade(float Up)
{
	const ACtGameMode* M = GetWorld()->GetAuthGameMode<ACtGameMode>(); const UCtSave* P = M ? M->Prefs() : nullptr;
	const int32 Style = P ? P->Colour : 0; const float N = Night(), Gold = (1 - FMath::SmoothStep(8.f, 34.f, Up)) * (1 - N), Warm = Style == 1 ? 0.f : 1.f; const bool bLens = !P || P->bLens;
	const auto Mix = [Warm](double R, double G, double B) { return FVector4(1 + (R - 1) * Warm, 1 + (G - 1) * Warm, 1 + (B - 1) * Warm, 1); };
	FPostProcessSettings& S = Look->Settings;
	// A camera left on daylight: the warmth comes from the sun, not from a tint over everything. Shade stays open and colours stay quiet.
	S.AutoExposureBias = FMath::Lerp(0.15f, -0.8f, N); // a night that stays dark, so lamps stand out
	S.WhiteTemp = 6500 + Warm * FMath::Lerp(250 + 450 * Gold, -250.f, N);
	S.ColorGainHighlights = Mix(1.02, 1.0, 0.95 - 0.04 * Gold); S.ColorGainMidtones = Mix(1.01, 1.0, 0.98); S.ColorGainShadows = Mix(0.985, 1.0, 1.015 + 0.03 * N);
	const float Sat = Style == 2 ? 0.8f : Style == 1 ? 1 : 0.9f, Con = Style == 0 ? 1.04f : 1, Lift = Style == 2 ? 0.012f : Style == 1 ? 0 : 0.0015f;
	S.ColorSaturation = FVector4(Sat, Sat, Sat, 1); S.ColorContrast = FVector4(Con, Con, Con, 1); S.ColorOffsetShadows = FVector4(Lift, Lift, Lift * 0.8, 0);
	S.BloomIntensity = (P ? P->Glow : 1) * FMath::Lerp(0.42f + 0.25f * Gold, 1.35f, N); S.FilmGrainIntensity = (P ? P->Grain : 1) * (Style == 2 ? 0.6f : FMath::Lerp(0.16f, 0.3f, N)); S.MotionBlurAmount = (P ? P->Blur : 1) * 0.22f; S.MotionBlurMax = 1.6f; // enough to feel speed; running must stay sharp
	S.VignetteIntensity = bLens ? 0.28f : 0; S.LensFlareIntensity = bLens ? 0.1f : 0; S.SceneFringeIntensity = bLens ? 0.08f : 0;
	Ambient->SetIntensity(FMath::Lerp(1.45f, 0.8f, N)); Fog->SetFogDensity(FMath::Lerp(0.005f + 0.004f * Gold, 0.014f, N)); // summer haze by day, the glow of the city hanging in the air at night
	Sun->SetLightColor(FMath::Lerp(FLinearColor(1, 0.95f, 0.87f), FLinearColor(1, 0.82f, 0.6f), Gold * Warm));
	Fog->SetSkyAtmosphereAmbientContributionColorScale(FLinearColor(1 + 0.08f * Warm, 1, 1 - 0.1f * Warm)); Fog->SetDirectionalInscatteringColor(FLinearColor(0.55f, 0.34f, 0.16f) * ((0.12f + 0.5f * Gold) * (1 - N)));
	const int32 Way = P ? P->Smooth : 0; const float Edge = P ? P->Sharp : 1;
	if (Way != Smooth) { static const int32 Ways[] = {4, 2, 1, 0}; Smooth = Way; if (IConsoleVariable* V = IConsoleManager::Get().FindConsoleVariable(TEXT("r.AntiAliasingMethod"))) V->Set(Ways[FMath::Clamp(Way, 0, 3)], ECVF_SetByCode); }
	if (Edge != Sharp) { Sharp = Edge; if (IConsoleVariable* V = IConsoleManager::Get().FindConsoleVariable(TEXT("r.Tonemapper.Sharpen"))) V->Set(0.3f * Edge, ECVF_SetByCode); }
}
