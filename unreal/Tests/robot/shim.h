#pragma once
#include <algorithm>
#include <climits>
#include <cmath>
#include <cstdarg>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <ctime>
#include <functional>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <vector>
typedef char TCHAR; typedef char ANSICHAR; typedef int32_t int32; typedef uint32_t uint32; typedef int64_t int64; typedef uint8_t uint8; typedef unsigned long long uint64;
#define TEXT(X) X
#define UTF8_TO_TCHAR(X) ((const TCHAR*)(X))
#define TCHAR_TO_UTF8(X) ((const char*)(X))
#define UCLASS(...)
#define USTRUCT(...)
#define UPROPERTY(...)
#define UFUNCTION(...)
#define UENUM(...)
#define GENERATED_BODY()
#define CROSSTOWN_API
#define MAX_int64 INT64_MAX
#define PI 3.14159265f
struct FMath {
 template<class T> static T Max(T A, T B) { return A > B ? A : B; } template<class T> static T Min(T A, T B) { return A < B ? A : B; }
 template<class T> static T Clamp(T V, T A, T B) { return V < A ? A : V > B ? B : V; } template<class T> static T Abs(T V) { return V < 0 ? -V : V; }
 static int32 RoundToInt32(double X) { return (int32)std::floor(X + .5); } static int32 FloorToInt32(double X) { return (int32)std::floor(X); } static int32 Rand32() { return rand(); } static int32 RandRange(int32 A, int32 B) { return A + rand() % (B - A + 1); }
 static double Fmod(double A, double B) { return std::fmod(A, B); } static double Frac(double A) { return A - std::floor(A); } static double Cos(double A) { return std::cos(A); } static double Sin(double A) { return std::sin(A); } static double DegreesToRadians(double A) { return A * PI / 180; } };
struct FString { std::string S; FString() {} FString(const char* C) : S(C ? C : "") {} explicit FString(std::string X) : S(std::move(X)) {}
 const char* operator*() const { return S.c_str(); } int32 Len() const { return (int32)S.size(); } bool IsEmpty() const { return S.empty(); } void Reset() { S.clear(); }
 FString Left(int32 N) const { return FString(S.substr(0, std::max(0, N))); } FString RightChop(int32 N) const { return FString(S.substr(std::min<size_t>(N, S.size()))); }
 FString ToUpper() const { FString R = *this; for (char& C : R.S) C = toupper(C); return R; } FString ToLower() const { FString R = *this; for (char& C : R.S) C = tolower(C); return R; }
 bool EndsWith(const char* E) const { size_t N = strlen(E); return S.size() >= N && !S.compare(S.size() - N, N, E); }
 FString Replace(const char* A, const char* B) const { std::string R = S; size_t P = 0; while ((P = R.find(A, P)) != R.npos) { R.replace(P, strlen(A), B); P += strlen(B); } return FString(R); }
 FString& operator+=(const FString& O) { S += O.S; return *this; } bool operator==(const FString& O) const { return S == O.S; } bool operator!=(const FString& O) const { return S != O.S; } bool operator<(const FString& O) const { return S < O.S; }
 static FString FromInt(int32 N) { return FString(std::to_string(N)); }
 static FString Printf(const char* F, ...) __attribute__((format(printf, 1, 2))) { char B[4096]; va_list A; va_start(A, F); vsnprintf(B, sizeof B, F, A); va_end(A); return FString(B); }
 template<class T> int32 ParseIntoArray(T& Out, const char* D) const { Out.Reset(); size_t P = 0, N = strlen(D); while (P <= S.size()) { size_t E = S.find(D, P); if (E == S.npos) E = S.size(); if (E > P) Out.Add(FString(S.substr(P, E - P))); P = E + N; } return Out.Num(); } };
inline FString operator+(const FString& A, const FString& B) { return FString(A.S + B.S); } inline FString operator+(const FString& A, const char* B) { return FString(A.S + B); } inline FString operator+(const char* A, const FString& B) { return FString(A + B.S); }
struct FText { std::string S; static FText AsNumber(int64 N) { std::string R = std::to_string(N < 0 ? -N : N); for (int I = (int)R.size() - 3; I > 0; I -= 3) R.insert(I, ","); FText T; T.S = (N < 0 ? "-" : "") + R; return T; } static FText FromString(const FString& X) { FText T; T.S = X.S; return T; } FString ToString() const { return FString(S); } };
struct FName : FString { using FString::FString; };
template<class T> struct TArray { std::vector<T> V; int32 Num() const { return (int32)V.size(); } bool IsEmpty() const { return V.empty(); } bool IsValidIndex(int32 I) const { return I >= 0 && I < Num(); } void Chk(int32 I) const { if (I < 0 || I >= Num()) { fprintf(stderr, "ARRAY INDEX %d of %d\n", I, Num()); abort(); } }
 T& operator[](int32 I) { Chk(I); return V[I]; } const T& operator[](int32 I) const { Chk(I); return V[I]; } int32 Add(const T& X) { V.push_back(X); return Num() - 1; } void Reset() { V.clear(); } void RemoveAt(int32 I) { Chk(I); V.erase(V.begin() + I); } void Insert(const T& X, int32 I) { if (I) Chk(I - 1); T Y = X; V.insert(V.begin() + I, Y); } void SetNum(int32 N) { V.resize(N); }
 int32 AddUnique(const T& X) { for (int32 I = 0; I < Num(); I++) if (V[I] == X) return I; return Add(X); } const T* GetData() const { return V.data(); } auto begin() { return V.begin(); } auto end() { return V.end(); } auto begin() const { return V.begin(); } auto end() const { return V.end(); } };
template<class K, class V> struct TMap { std::map<K, V> M; }; template<class F> using TFunction = std::function<F>; template<class T> std::remove_reference_t<T>&& MoveTemp(T&& X) { return (std::remove_reference_t<T>&&)X; }
struct FLinearColor; struct FColor { uint8 R, G, B, A; FColor(uint8 r, uint8 g, uint8 b, uint8 a = 255) : R(r), G(g), B(b), A(a) {} };
struct FLinearColor { float R = 0, G = 0, B = 0, A = 1; FLinearColor() {} constexpr FLinearColor(float r, float g, float b, float a = 1) : R(r), G(g), B(b), A(a) {} FLinearColor(const FColor& C) { auto L = [](int X) { return std::pow(X / 255.f, 2.2f); }; R = L(C.R); G = L(C.G); B = L(C.B); } FLinearColor operator*(const FLinearColor& O) const { return {R * O.R, G * O.G, B * O.B, A * O.A}; } };
struct FVector2D { double X = 0, Y = 0; bool Equals(FVector2D O, double T) const { return std::abs(X - O.X) <= T && std::abs(Y - O.Y) <= T; } FVector2D() {} FVector2D(double x, double y) : X(x), Y(y) {} FVector2D operator+(FVector2D O) const { return {X + O.X, Y + O.Y}; } FVector2D operator-(FVector2D O) const { return {X - O.X, Y - O.Y}; } FVector2D operator*(double S) const { return {X * S, Y * S}; } }; struct FVector3f { float X, Y, Z; };
struct FVector { double X = 0, Y = 0, Z = 0; FVector() {} FVector(double x, double y, double z) : X(x), Y(y), Z(z) {} FVector operator+(FVector O) const { return {X + O.X, Y + O.Y, Z + O.Z}; } static const FVector ZeroVector; static double Dist2D(FVector A, FVector B) { return std::hypot(A.X - B.X, A.Y - B.Y); } static double Dist(FVector A, FVector B) { return Dist2D(A, B); } }; struct FRotator { double Pitch = 0, Yaw = 0, Roll = 0; }; struct FTransform {};
template<class T> struct TObjectPtr { T* P = nullptr; TObjectPtr() {} TObjectPtr(T* X) : P(X) {} operator T*() const { return P; } T* operator->() const { return P; } T& operator*() const { return *P; } }; template<class T> bool IsValid(const T& X) { return !!X; }
template<class T> struct TWeakObjectPtr { T* P = nullptr; bool IsValid() const { return P; } T* operator->() const { return P; } }; struct UObject { virtual ~UObject() {} }; struct UWorld; struct AGameModeBase; struct AActor : UObject { UWorld* GetWorld() const; virtual void Tick(float) {} virtual void BeginPlay() {} FVector Loc; FVector GetActorLocation() const { return Loc; } FRotator GetActorRotation() const { return {}; } };
struct APawn : AActor {}; struct ACharacter : APawn {}; struct AController : AActor { APawn* Pw = nullptr; APawn* GetPawn() const { return Pw; } }; extern AGameModeBase* TheMode; struct UWorld { template<class T> T* GetAuthGameMode() { return (T*)TheMode; } double GetTimeSeconds() const { return 0; } };
struct FKey { const char* N; bool operator<(const FKey& O) const { return strcmp(N, O.N) < 0; } }; struct EKeys {
#define KK(X) static inline const FKey X{#X};
KK(X) KK(P) KK(T) KK(Tab) KK(Escape) KK(Gamepad_Special_Right) KK(W) KK(A) KK(S) KK(D) KK(R) KK(C) KK(E) KK(F) KK(Q) KK(Zero) KK(One) KK(Two) KK(Three) KK(Four) KK(Five) KK(Six) KK(Seven) KK(Eight) KK(Nine) KK(NumPadZero) KK(NumPadOne) KK(NumPadTwo) KK(NumPadThree) KK(NumPadFour) KK(NumPadFive) KK(NumPadSix) KK(NumPadSeven) KK(NumPadEight) KK(NumPadNine) KK(Up) KK(Down) KK(Left) KK(Right) KK(Enter) KK(BackSpace) KK(LeftMouseButton) KK(RightMouseButton) KK(MouseScrollUp) KK(MouseScrollDown) KK(Gamepad_FaceButton_Bottom) KK(Gamepad_FaceButton_Left) KK(Gamepad_FaceButton_Right) KK(Gamepad_FaceButton_Top) KK(Gamepad_DPad_Up) KK(Gamepad_DPad_Down) KK(Gamepad_DPad_Left) KK(Gamepad_DPad_Right) };
struct FBox2D { FVector2D Min, Max; FBox2D() {} FBox2D(FVector2D A, FVector2D B) : Min(A), Max(B) {} bool IsInside(FVector2D P) const { return P.X > Min.X && P.X < Max.X && P.Y > Min.Y && P.Y < Max.Y; } };
enum class EMouseLockMode { LockInFullscreen }; struct FInputModeGameOnly {}; struct FInputModeGameAndUI { void SetHideCursorDuringCapture(bool) {} void SetLockMouseToViewportBehavior(EMouseLockMode) {} }; extern FVector2D Mouse;
extern std::string Pressed; struct APlayerController : AController { bool bShowMouseCursor = false; template<class M> void SetInputMode(const M&) {} void GetViewportSize(int32& W, int32& H) const { W = 1920; H = 1080; } void SetMouseLocation(int32 X, int32 Y) { Mouse = FVector2D(X, Y); } bool GetMousePosition(float& X, float& Y) const { X = (float)Mouse.X; Y = (float)Mouse.Y; return true; } bool bShouldPerformFullTickWhenPaused = false; bool Held = false; bool SetPause(bool B) { Held = B; return true; } virtual void PlayerTick(float) {} bool WasInputKeyJustPressed(const FKey& K) const { return Pressed == K.N; } bool IsInputKeyDown(const FKey& K) const { return Pressed == K.N; } };
struct AGameModeBase : AActor { virtual void StartPlay() {} virtual void RestartPlayer(AController*) {} }; struct USaveGame : UObject {}; typedef uint8 ELightDummy;
template<class T, class U> T* Cast(U* X) { return dynamic_cast<T*>(X); } template<class T, class U> const T* Cast(const U* X) { return dynamic_cast<const T*>(X); }
extern APlayerController* TheC; struct UGameplayStatics { static APlayerController* GetPlayerController(const UObject*, int32) { return TheC; } static APawn* GetPlayerPawn(const UObject*, int32); static bool SaveGameToSlot(USaveGame*, const FString&, int32) { return true; } }; namespace EQuitPreference { enum T { Quit }; } struct FIntPoint { int32 X, Y; FIntPoint(int32 x, int32 y) : X(x), Y(y) {} bool operator!=(const FIntPoint& O) const { return X != O.X || Y != O.Y; } }; namespace EWindowMode { enum Type : int {}; inline Type ConvertIntToWindowMode(int32 N) { return (Type)N; } }
struct UGameUserSettings : UObject { static UGameUserSettings* GetGameUserSettings() { static UGameUserSettings G; return &G; } int32 Q[9] = {2, 2, 2, 2, 3, 3, 2, 2, 2}; float Sc = 70, Lim = 60; EWindowMode::Type Md = (EWindowMode::Type)1; FIntPoint Sz{1920, 1080}; bool V = false;
 static void Ok(int32 N, int32 A, int32 B) { if (N < A || N > B) { fprintf(stderr, "SETTING %d\n", N); abort(); } }
 void SetViewDistanceQuality(int32 N) { Ok(N, 0, 3); Q[0] = N; } int32 GetViewDistanceQuality() const { return Q[0]; }
 void SetShadowQuality(int32 N) { Ok(N, 0, 3); Q[1] = N; } int32 GetShadowQuality() const { return Q[1]; }
 void SetGlobalIlluminationQuality(int32 N) { Ok(N, 0, 3); Q[2] = N; } int32 GetGlobalIlluminationQuality() const { return Q[2]; }
 void SetReflectionQuality(int32 N) { Ok(N, 0, 3); Q[3] = N; } int32 GetReflectionQuality() const { return Q[3]; }
 void SetAntiAliasingQuality(int32 N) { Ok(N, 0, 3); Q[4] = N; } int32 GetAntiAliasingQuality() const { return Q[4]; }
 void SetTextureQuality(int32 N) { Ok(N, 0, 3); Q[5] = N; } int32 GetTextureQuality() const { return Q[5]; }
 void SetVisualEffectQuality(int32 N) { Ok(N, 0, 3); Q[6] = N; } int32 GetVisualEffectQuality() const { return Q[6]; }
 void SetPostProcessingQuality(int32 N) { Ok(N, 0, 3); Q[7] = N; } int32 GetPostProcessingQuality() const { return Q[7]; }
 void SetShadingQuality(int32 N) { Ok(N, 0, 3); Q[8] = N; } int32 GetShadingQuality() const { return Q[8]; }
 void GetResolutionScaleInformationEx(float& A, float& N, float& L, float& H) const { A = Sc / 100; N = Sc; L = 25; H = 100; } void SetResolutionScaleValueEx(float N) { Ok((int32)N, 50, 100); Sc = N; } void ApplyNonResolutionSettings() {} void ApplySettings(bool) {} void SaveSettings() {} void ConfirmVideoMode() {}
 EWindowMode::Type GetFullscreenMode() const { return Md; } void SetFullscreenMode(EWindowMode::Type T) { Ok(T, 0, 2); Md = T; } FIntPoint GetScreenResolution() const { return Sz; } FIntPoint GetDesktopResolution() const { return {1920, 1080}; } void SetScreenResolution(FIntPoint P) { Ok(P.Y, 720, 2160); Sz = P; } bool IsVSyncEnabled() const { return V; } void SetVSyncEnabled(bool B) { V = B; } float GetFrameRateLimit() const { return Lim; } void SetFrameRateLimit(float N) { Lim = N; } };
struct UKismetSystemLibrary { static bool GetSupportedFullscreenResolutions(TArray<FIntPoint>& O) { for (int H : {600, 720, 900, 1080, 1440}) O.Add(FIntPoint(H * 16 / 9, H)); return true; } static void QuitGame(const UObject*, APlayerController*, int, bool) {} };
struct FDateTime { static FDateTime Now() { return {}; } int32 GetYear() const { return 2026; } int32 GetMonth() const { return 1; } int32 GetDay() const { return 2; } };
enum EB { SE_BLEND_Translucent }; struct FTexture {}; inline FTexture* GWhiteTexture = nullptr;
struct FCompositeFont; struct FSlateFontInfo { int Size; bool Bold; FSlateFontInfo(std::shared_ptr<const FCompositeFont>, int S) : Size(S), Bold(true) {} }; enum class EFontHinting { Default }; enum class EFontLoadingPolicy { LazyLoad }; struct FCompositeFont {}; struct FStandaloneCompositeFont : FCompositeFont { FStandaloneCompositeFont(const char*, FString, EFontHinting, EFontLoadingPolicy) {} };
#define NAME_None ""
template<class T> using TSharedPtr = std::shared_ptr<T>; template<class T, class... A> std::shared_ptr<T> MakeShared(A... X) { return std::make_shared<T>(X...); }
struct FPaths { static FString ProjectContentDir() { return ""; } static FString ConvertRelativePathToFull(const FString& S) { return S; } }; inline FString operator/(const FString& A, const char* B) { return A + B; } struct FApp { static double GetDeltaTime() { return 0.016; } }; struct UFont : UObject {}; template<class T> T* LoadObject(UObject*, const char*) { static T X; return &X; }
extern const float Adv[2][128]; struct FMeasure { FVector2D Measure(const FString& T, FSlateFontInfo F) const { double W = 0; for (unsigned char C : T.S) W += Adv[F.Bold][C < 128 ? C : 'n']; return {W * F.Size / 0.75, F.Size / 0.75 * 1.36}; } }; struct FRen { FMeasure* GetFontMeasureService() { static FMeasure M; return &M; } }; struct FSlateApplication { static FSlateApplication& Get() { static FSlateApplication A; return A; } FRen* GetRenderer() { static FRen R; return &R; } };
extern FILE* Out; struct FCanvasItem { EB BlendMode; FLinearColor Col; void SetColor(const FLinearColor& C) { Col = C; } virtual void Draw() const = 0; virtual ~FCanvasItem() {} };
struct FCanvasTextItem : FCanvasItem { const UFont* Font = nullptr; FVector2D P; std::string T; FSlateFontInfo F; FCanvasTextItem(FVector2D p, FText t, FSlateFontInfo f, FLinearColor c) : P(p), T(t.S), F(f) { Col = c; } void EnableShadow(FLinearColor) {} void Draw() const override { if (!Font) { fprintf(stderr, "TEXT WITHOUT A FONT\n"); abort(); } fprintf(Out, "T %f %f %d %d %f %f %f %f %s\n", P.X, P.Y, F.Size, F.Bold, Col.R, Col.G, Col.B, Col.A, T.c_str()); } };
struct FCanvasTileItem : FCanvasItem { FVector2D P, S; FCanvasTileItem(FVector2D p, FVector2D s, FLinearColor c) : P(p), S(s) { Col = c; } void Draw() const override { fprintf(Out, "B %f %f %f %f %f %f %f %f\n", P.X, P.Y, S.X, S.Y, Col.R, Col.G, Col.B, Col.A); } };
struct FCanvasLineItem : FCanvasItem { FVector2D A, B; float LineThickness = 1; FCanvasLineItem(FVector2D a, FVector2D b) : A(a), B(b) {} void Draw() const override { fprintf(Out, "L %f %f %f %f %f %f %f %f %f\n", A.X, A.Y, B.X, B.Y, LineThickness, Col.R, Col.G, Col.B, Col.A); } };
struct FCanvasTriangleItem : FCanvasItem { FVector2D A, B, C; FCanvasTriangleItem(FVector2D a, FVector2D b, FVector2D c, FTexture*) : A(a), B(b), C(c) {} void Draw() const override { fprintf(Out, "V %f %f %f %f %f %f\n", A.X, A.Y, B.X, B.Y, C.X, C.Y); } };
struct UCanvas { FVector Project(const FVector& P, bool = true) const { return FVector(0, 0, -1); } int32 SizeX = 1920, SizeY = 1080; void DrawItem(const FCanvasItem& I) { if (Out) I.Draw(); } }; struct AHUD : AActor { UCanvas* Canvas = nullptr; APlayerController* PlayerOwner = nullptr; virtual void DrawHUD() {} };
template<class T> struct TActorIterator { TActorIterator(UWorld*) {} explicit operator bool() const { return false; } void operator++() {} T* operator->() const { return nullptr; } T* operator*() const { return nullptr; } };
