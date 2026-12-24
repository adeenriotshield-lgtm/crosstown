// Prints markets and plays a scripted run; Tests/run.sh compares it with the original JavaScript game.
#include "../Source/Crosstown/Core/CtRules.h"
#include "../Source/Crosstown/Core/CtRoads.h"
#include <cstdio>
#include <cassert>
#undef NDEBUG
#include <cassert>
int main()
{
	using namespace Ct;
	for (uint32_t Seed : {1u, 11u, 4000000000u, 123456789u}) for (int D = 1; D <= 30; D++) for (int P = 0; P < 8; P++)
	{
		Market M = MarketFor(Seed, D, P); printf("%u %d %d", Seed, D, P); for (int V : M.Price) printf(" %d", V); for (auto& N : M.Items) printf(" | %s", N.Text.c_str()); puts("");
	}
	State S; S.Begin(11); int Steps = 0;
	auto Best = [&] { int G = -1; double B = 9; for (int I = 0; I < 12; I++) if (S.MaxBuy(I)) { double X = double(S.Now.Price[I] - Goods[I].Lo) / (Goods[I].Hi - Goods[I].Lo); if (X < B) { B = X; G = I; } } return G; };
	while (true)
	{
		for (int I = 0; I < 12; I++) if (S.Held[I] && S.Now.Price[I]) assert(S.Sell(I, S.Held[I]));
		int G = Best(); if (G >= 0) assert(S.Buy(G, S.MaxBuy(G)));
		printf("run %d %d %lld %lld %d %.6f\n", S.Day, S.At, (long long)S.Cash, (long long)S.Debt, S.Used(), S.Heat);
		State T; assert(T.Load(S.Save())); assert(T.Save() == S.Save()); assert(T.Now.Price == S.Now.Price);
		if (!S.Travel((S.At + 1 + S.Day % 7) % 8)) break;
		Steps++;
	}
	assert(Steps == 29); assert(!S.Buy(0, 0)); assert(!S.Sell(0, 1000000)); State Bad; assert(!Bad.Load("junk"));
	// traffic: every lane stays in the city, on the right-hand side, and pursuit reaches its target
	Grid R; Random F{5};
	for (int K = 0; K < 2000; K++)
	{
		int I = F.Int(0, 5), J = F.Int(0, 5), D = F.Int(0, 3), L = F.Int(0, 1);
		for (int N = 0; N < 50; N++)
		{
			D = R.Turn(I, J, D, L, F.Next()); int X = I + R.StepX(D), Y = J + R.StepY(D); assert(R.Inside(X, Y));
			Vec A = R.ExitPoint(I, J, D, L), B = R.StopPoint(X, Y, D, L); assert(Dot(B - A, R.Dir(D)) > 2000); assert(std::fabs(Dot(B - A, R.Right(D))) < 1); assert(Dot(A - R.Cross(I, J), R.Right(D)) > 0); I = X; J = Y;
		}
		Vec Goal = R.Cross(F.Int(0, 5), F.Int(0, 5)); int N = 0; for (; N < 20 && Len(R.Cross(I, J) - Goal) > 1; N++) { D = R.Turn(I, J, D, L, 0, &Goal); I += R.StepX(D); J += R.StepY(D); } assert(N < 20);
	}
	for (double T = 0; T < 70; T += .1) assert(Signal(T, 0) == 2 || Signal(T, 1) == 2); // never both moving
	fprintf(stderr, "rules and roads ok\n");
}
