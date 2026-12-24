using UnrealBuildTool;

public class CrosstownTarget : TargetRules
{
	public CrosstownTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.Add("Crosstown");
	}
}
