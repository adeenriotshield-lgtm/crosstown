using UnrealBuildTool;

public class CrosstownEditorTarget : TargetRules
{
	public CrosstownEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.Add("Crosstown");
	}
}
