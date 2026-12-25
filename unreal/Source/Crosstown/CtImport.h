// Editor only: turns the .ctm meshes made by ArtTools into Unreal static meshes. Content/Python/setup_crosstown.py calls it.
#pragma once
#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "CtImport.generated.h"

class USkeletalMesh;
class UStaticMesh;
class UMaterialInterface;

UCLASS()
class CROSSTOWN_API UCtImport : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()
public:
	/** Reads a mesh file and makes, or remakes, the asset PackagePath/Name. Materials are looked up as MaterialPath/M_<name>. */
	UFUNCTION(BlueprintCallable, Category = "Crosstown")
	static UStaticMesh* ImportMesh(const FString& File, const FString& PackagePath, const FString& Name, const FString& MaterialPath, bool bNanite);
	/** Reads a .ctp person made by ArtTools/people.py. It shares Like's skeleton, so the same animations fit. */
	UFUNCTION(BlueprintCallable, Category = "Crosstown")
	static USkeletalMesh* ImportPerson(const FString& File, const FString& PackagePath, const FString& Name, const FString& MaterialPath, USkeletalMesh* Like);
};
