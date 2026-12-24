// Replays the moves written by compare.js and prints the state after each one; run.sh compares it with the original game.
#include "../Source/Crosstown/Core/CtRules.h"
#include "../Source/Crosstown/Core/CtRoads.h"
#include <cstdio>
#include <iostream>
#include <sstream>
#undef NDEBUG
#include <cassert>
using namespace Ct;
static std::string F6(double X) { char B[64]; snprintf(B, sizeof B, "%.4f", X + 1e-7); std::string S = B; return S == "-0.0000" ? "0.0000" : S; }
template <class T> static std::string Join(const T& L, const char* By) { std::ostringstream O; bool B = false; for (const auto& X : L) { O << (B ? By : "") << X; B = true; } return O.str(); }
template <class D> static std::string Pile(const D& L) { std::string S; for (const auto& X : L.L) S += (S.empty() ? "" : ",") + std::to_string(X.first) + ":" + std::to_string(X.second); return S; }
template <class D, class E> static std::string Pile(const D& L, const E& C) { std::string S; for (const auto& X : L.L) S += (S.empty() ? "" : ",") + std::to_string(X.first) + ":" + std::to_string(X.second) + "@" + F6(C.Get(X.first)); return S; }
static std::string Dump(const State& S)
{
	std::ostringstream O; std::string E;
	O << S.Day << ' ' << S.At << ' ' << S.Cash << ' ' << S.Bank << ' ' << S.Debt << ' ' << S.Coat << ' ' << S.Crew << ' ' << S.Health << ' ' << F6(S.Heat) << ' ' << S.R << ' ' << S.CopRank << ' ' << S.Warned << ' ' << S.Borrowed << '\n';
	std::string P; for (auto& X : S.Prices) if (X.second) P += (P.empty() ? "" : ",") + std::to_string(X.first) + ":" + std::to_string(X.second);
	O << "inv " << Pile(S.Inv, S.Cost) << " stash " << Pile(S.Stash, S.StashCost) << " guns " << Pile(S.Guns) << " price " << P << '\n';
	for (const Event& X : S.Q)
	{
		if (!E.empty()) E += " ## ";
		if (X.Kind == Event::Talk) E += "talk|" + std::to_string(X.Story) + "|" + std::to_string(X.Node) + "|" + std::to_string(X.N) + "|" + X.Said + "|" + Join(X.Sum, "/");
		else E += std::string(X.Kind == Event::Message ? "msg" : X.Kind == Event::Ask ? "ask" : "pick") + "|" + X.Title + "|" + X.Text + "|" + X.Yes + "|" + X.No + "|" + X.Tone + "|" + X.Art;
	}
	O << "q " << E << "\nnews "; std::vector<std::string> N, T; for (auto& X : S.Items) N.push_back(std::to_string(X.Good) + " " + std::to_string(X.Dir) + " " + X.Text); for (auto& X : S.Tips) T.push_back(S.TipText(X)); O << Join(N, "/") << " tips " << Join(T, "/") << '\n';
	if (S.Fight.On) O << "fight " << S.Fight.Lvl << ' ' << S.Fight.Deputies << ' ' << S.Fight.Start << ' ' << F6(S.Fight.Hp) << ' ' << Join(S.Fight.Log, "/") << ' ' << S.Fight.Done << '\n';
	if (S.Over.On) O << "over " << S.Over.How << ' ' << S.Over.Dead << ' ' << S.Over.Net << ' ' << State::Rank(S.Over.Net) << ' ' << State::Score(S.Over.Net) << '\n';
	O << "worth " << S.Hist.back() << ' ' << S.Net() << ' ' << S.Capacity() << ' ' << S.Used() << ' ' << S.Profit << ' ' << S.Best << ' ' << S.BestText << ' ' << S.Trades << ' ' << S.Wins << ' ' << S.StockProfit << '\n';
	if (S.Classic) return O.str();
	for (int K = 0; K < SkillCount; K++) O << (K ? " " : "") << S.Lv[K] << '.' << S.Xp[K];
	O << "  " << S.HomeAt << ' ' << S.Energy << ' ' << S.Karma << ' ' << Join(S.BagsOwned, "+") << ' ' << Join(S.Rep, "/") << ' ' << Join(S.Known, "/") << ' ' << Join(S.Told, "/") << '\n';
	O << "port " << Pile(S.Port, S.PortCost) << " parts " << Pile(S.Parts) << " lab " << S.LabLv; if (S.Batch.On) O << ' ' << S.Batch.B << ' ' << Join(S.Batch.Mixers, "+") << ' ' << S.Batch.N << ' ' << S.Batch.Q << ' ' << S.Batch.Cost << ' ' << S.Batch.Ready << ' ' << S.Batch.Bad;
	O << " mixes "; bool B = false; for (auto& M : S.Mixes) { O << (B ? "/" : "") << M.Name << ' ' << M.Key << ' ' << Join(M.T, "+") << ' ' << F6(M.Q) << ' ' << M.Lo << ' ' << M.Hi; B = true; }
	O << "\nlast " << S.Last.Note << "\nask "; const Deal D = S.DealNow(); if (D.Good < 0) O << "-"; else O << D.Good << ':' << D.Price << ':' << D.N;
	O << ' ' << S.Demand() << ' ' << S.LovedAt(S.At) << ' ' << S.RaidedFor(0, S.Day) << S.RaidedFor(1, S.Day) << S.RaidedFor(2, S.Day) << ' '; for (int I = 0; I < 8; I++) O << (I ? "," : "") << S.StockPrice(I) << (S.Read(I) > 0 ? "+" : S.Read(I) < 0 ? "-" : "");
	std::vector<std::string> K; for (auto& X : S.StockNews()) K.push_back(X.Text); O << ' ' << Join(K, "/") << ' ' << S.CrewPrice() << ' ' << S.TipPrice() << ' ' << S.DoctorPrice() << ' ' << S.Tribute() << ' ' << F6(S.RunOdds()) << '\n';
	return O.str();
}
static std::vector<int> Nums(std::string T) { std::vector<int> L; if (T == "-") return L; for (char& C : T) if (C == '+') C = ' '; std::istringstream I(T); int X; while (I >> X) L.push_back(X); return L; }
static void Roads()
{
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
}
int main()
{
	Roads(); State S; std::string Line; int Count = 0;
	while (std::getline(std::cin, Line))
	{
		std::istringstream I(Line); std::string Gt, T; I >> Gt >> T; puts(Line.c_str());
		if (T == "new")
		{
			uint32_t Seed; int Cl, Days, Kind; std::string K; I >> Seed >> Cl >> Days >> K >> Kind; S.Begin(Seed, Cl, Days, Nums(K));
			if (Kind == 1) S.Cash = 400000; if (Kind == 2 && !Cl) { S.Karma = -70; S.Rep = {-70, -30, 65}; } if (Kind == 5 && !Cl) { S.Karma = 80; S.Rep = {70, 30, -80}; S.Cash = 60000; }
			if (Kind == 3 && !Cl) { S.LabLv = 3; S.Coat = 500; S.Cash = 200000; for (int P = 0; P < 11; P++) S.Parts.Set(P, 20); }
			fputs(Dump(S).c_str(), stdout); continue;
		}
		Action A; A.T = T; int Yes; std::string M; I >> A.G >> A.I >> A.N >> Yes >> A.At >> A.How >> A.B >> M; A.Yes = Yes; A.Mix = Nums(M);
		if (++Count % 7 == 0) { State C; const std::string Was = S.Save(); assert(C.Load(Was)); assert(C.Save() == Was); C.Last = S.Last; S = C; } // carry on from a save
		puts(S.Act(A) ? "yes" : "no"); fputs(Dump(S).c_str(), stdout);
	}
	State Bad; assert(!Bad.Load("junk")); assert(!Bad.Load("ct2 1 2 3")); const std::string Good = S.Save(); assert(!Bad.Load(Good.substr(0, Good.size() / 2)));
	fprintf(stderr, "rules, saves and roads ok\n");
}
