// Reads the keyboard, mouse and gamepad, moves the player or the car, and runs the menus.
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/PlayerController.h"
#include "Core/CtRules.h"
#include "CtController.generated.h"

class ACtCar;
class ACtCharacter;
class ACtGameMode;
class ACtNpc;

/** One line of a menu. */
struct FCtRow
{
	FString Label, Value, Note;       // Note shows under the menu while the row is picked
	TFunction<void()> Go;
	TFunction<void(int32)> Change;    // A and D
	TFunction<void()> Quick;          // Q: the whole deal in one press
	bool bOn = true, bText = false, bAmount = false; // bText rows are only for reading
	float Bar = -1;                   // 0 to 1 draws a meter
	int32 Tone = 0;                   // 1 good, -1 bad
	TArray<float> Spark;
};
struct FCtBubble { FString Text; int32 Day = 0; bool bMine = false; };
/** A place on the screen the mouse can press: a row of the open page, or a button. */
struct FCtArea { FBox2D Box; int32 Id = 0; enum { Less = -1, More = -2, All = -3, Close = -4, None = -9 }; };
struct FCtPage
{
	FString Title, Body, Note;
	TArray<FCtRow> Rows;
	TFunction<void()> All; FString AllText; // X: something for the whole page
	TArray<float> Chart; float ChartLine = 0; FString ChartFrom, ChartTo;
	FLinearColor Color = FLinearColor(0.67f, 0.02f, 0.02f), Face = FLinearColor(0, 0, 0, 0);
	bool bForced = false, bFull = false, bPhone = false; // bForced: no way back without choosing. bFull: covers the whole screen. bPhone: drawn on the phone
	TArray<FCtBubble> Chat;
};

UCLASS()
class CROSSTOWN_API ACtController : public APlayerController
{
	GENERATED_BODY()
public:
	ACtController() { bShouldPerformFullTickWhenPaused = true; }
	virtual void BeginPlay() override;
	virtual void PlayerTick(float Dt) override;
	void CloseMenu();
	void LeaveCar(bool bForce);
	bool InCar() const;
	/** Puts the player's body in a car and hands over the wheel. */
	void Board(ACtCar* Car);

	bool bFrozen = false, bMenu = false, bTitle = false;
	bool HasBack() const { return !Page.bForced; }
	/** Shows whatever the game wants answered next; otherwise the open menu, or the street. */
	void Flow();
	void OpenTitle();
	void CloseAll();
	FCtPage Page;
	mutable TArray<FCtArea> Areas; // filled in by the HUD as it draws
	int32 Under() const; // the area the mouse is over
	UPROPERTY() TObjectPtr<ACtNpc> Friend; // who you are talking to
	FString Prompt;
	int32 Pick = 0;
private:
	ACtGameMode* Mode() const;
	bool Hit(const FKey& A, const FKey& B) const { return WasInputKeyJustPressed(A) || WasInputKeyJustPressed(B); }
	void Look(float Dt);
	void OnFoot(float Dt);
	void Driving(float Dt);
	void MenuKeys(float Dt);
	/** Shows the mouse pointer while a page is open and hides it again in the street. */
	void Pointer();
	FVector2D MouseWas = FVector2D(-1, -1); bool bPointer = false; float PressTimer = 0; int32 Pressed = 0;
	void EnterCar();
	void Use();
	void Talk(class ACtNpc* To);
	// menus: CtMenus.cpp. A page is a function that fills in Page; the open ones are stacked
	struct FLayer { TFunction<void()> Draw; int32 Pick = 0; };
	TArray<FLayer> Open;
	void Show(TFunction<void()> Draw);
	void Back();
	void Redraw();
	void Begin(const FString& Title, const FString& Body = FString());
	FCtRow& Row(const FString& Label, const FString& Value, TFunction<void()> Go, bool bOn = true, const FString& Note = FString());
	FCtRow& Info(const FString& Label, const FString& Value = FString());
	FCtRow& AmountRow(const FString& Label, int64 Most, bool bMoney, TFunction<void(int64)> Go);
	bool Do(const Ct::Action& A, const TCHAR* Sound = TEXT("tap"));
	void Energy();
	void SkillInfo(int32 K);
	void KarmaInfo();
	void TrainRow(const TCHAR* At, int32 K, const TCHAR* What);
	void PageEvent();
	void PageFight();
	void PageEnd();
	void PageTitle();
	void PageScores();
	void PageHow();
	void PageTrade();
	/** Sells everything that has gone up in price. */
	void SellUp();
	void PageGood(int32 G, bool bSell);
	void PageMetro(bool bRoad = false);
	void PagePhone();
	void PageContacts();
	void PageChat(int32 Who);
	void PagePrices();
	void PagePlaces();
	void OpenPhone();
	void Send(int32 Who, const FString& Mine, const FString& Reply);
	FString Quote(int32 Place) const;
	/** At the end of a road out of town: asks where to, or turns you round. */
	bool AtExit();
	bool bAtExit = false, bPhone = false;
	void PageBank(bool bIn);
	void PageShark(bool bRepay);
	void PageStash();
	void PageStashGood(int32 G, bool bIn);
	void PageTrain(const FString& Kind);
	void PagePub();
	void PageBags();
	void PageKitchen();
	void PageShop();
	void PageOffice(bool bBurgers);
	void PageDoctor();
	void PageCasino();
	void PageGuns();
	void PageHomes();
	void PageAlley();
	void PageLab();
	void PageCrew();
	void PageDeal();
	void PageStocks();
	void PageStock(int32 I, bool bBuy);
	void PageYou();
	void PagePause();
	void PageSettings();
	void PageGraphics();
	void PageDisplay(); void PagePicture();
	void PageControls();
	FCtRow& Option(const FString& Label, const FString& Value, TFunction<void(int32)> Change, const FString& Note = FString());
	void PageFinish();
	int64 Amount = MAX_int64, Most = 0, Unit = 1;
	float MoveTimer = 0, TypeTimer = 0;
	int32 LabBase = 0, LabHow = 1, Colour = 0;
	std::vector<int> LabMix;
	FString Result;
	FIntPoint WantSize = FIntPoint(0, 0); int32 WantMode = -1; // picked but not applied yet
	void Check(float Dt);
	float CheckFor = 0; int32 CheckStep = -1;
	float HoldTimer = 0, LookIdle = 0;
public:
	float Zoom = 1, ZoomTo = 1; // the mouse wheel: 0.4 is over the shoulder, 2.6 is far back
	int32 HeldSteps = 0;
	UPROPERTY() TObjectPtr<ACtCharacter> Walker; // the player's body while they are driving
};
