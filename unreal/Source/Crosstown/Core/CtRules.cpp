#include "CtRules.h"

namespace Ct
{
	const std::vector<Good> Goods = {
		{"coke", "Cocaine", 15000, 29000, Up, ""}, {"heroin", "Heroin", 5500, 13000, Up, ""}, {"mda", "MDA", 1500, 4400, None, ""},
		{"acid", "Acid", 1000, 4400, Down, "A basement lab flooded the block with cheap acid."}, {"pcp", "PCP", 1000, 2500, None, ""}, {"shrooms", "Shrooms", 630, 1300, None, ""},
		{"opium", "Opium", 540, 1250, Up, ""}, {"hash", "Hashish", 480, 1280, Down, "A freighter from Tangier just unloaded. Hashish is going for nothing."},
		{"weed", "Weed", 315, 890, Down, "A boat slipped past the Coast Guard. Weed has bottomed out."}, {"peyote", "Peyote", 220, 700, None, ""},
		{"speed", "Speed", 90, 250, Up, ""}, {"ludes", "Ludes", 11, 60, Down, "Somebody cleaned out a pharmacy. Ludes are dirt cheap."}};
	const std::vector<Place> Places = {
		{"Boyle Heights", 7, 12, true, true, false}, {"Hollywood", 8, 12, false, false, false}, {"Griffith Park", 6, 12, false, false, false}, {"Downtown", 4, 10, false, false, true},
		{"Santa Monica", 6, 12, false, false, false}, {"Venice", 4, 11, false, false, false}, {"Westwood", 6, 12, false, false, true}, {"Long Beach", 6, 12, false, false, false}};

	uint32_t Hash(std::initializer_list<int64_t> N)
	{
		uint32_t H = 2166136261u;
		for (int64_t X : N) { H ^= (uint32_t)X; H *= 16777619u; H ^= H >> 13; H *= 1540483477u; H ^= H >> 15; }
		return H;
	}
	double Random::Next()
	{
		R += 0x6D2B79F5u;
		uint32_t T = R;
		T = (T ^ (T >> 15)) * (T | 1u);
		T ^= T + (T ^ (T >> 7)) * (T | 61u);
		return (double)(T ^ (T >> 14)) / 4294967296.0;
	}
	static int Round(double X) { return (int)std::floor(X + 0.5); }

	// Three crews supply the goods in turn. A raid makes a crew's goods dear for three days.
	static bool Raided(uint32_t Seed, int Crew, int Day)
	{
		for (int D = std::max(4, Day - 2); D <= Day; D++) if (Random{Hash({(int64_t)Seed, D, Crew, 811})}.Next() < 0.035) return true;
		return false;
	}

	Market MarketFor(uint32_t Seed, int Day, int At)
	{
		const int Count = (int)Goods.size();
		Random F{Hash({(int64_t)Seed, Day, At, 77})};
		Market M; M.Price.assign(Count, 0);
		const Place& P = Places[At];
		int N = F.Next() < 0.7 ? 1 : 0;
		if (N && F.Next() < 0.4) N = 2;
		if (N == 2 && F.Next() < 0.05) N = 3;
		if (Day == 1) N = 0;
		while (N > 0)
		{
			const int G = F.Int(0, Count - 1);
			if (M.Price[G]) continue;
			const Good& X = Goods[G];
			if (X.Kind == Up)
			{
				M.Price[G] = F.Int(X.Lo, X.Hi) * 4;
				std::string Low = X.Name; for (char& C : Low) C = (char)tolower(C);
				M.Items.push_back({G, 1, F.Next() < 0.5 ? "Big " + Low + " bust. Buyers are paying four times the usual." : "The block is dry. " + std::string(X.Name) + " is going for ridiculous money."});
				N--;
			}
			else if (X.Kind == Down)
			{
				M.Price[G] = std::max(1, Round(F.Int(X.Lo, X.Hi) / 4.0));
				M.Items.push_back({G, -1, X.DownText});
				N--;
			}
		}
		int Left = F.Int(P.Min, P.Max);
		for (int V : M.Price) if (V) Left--;
		while (Left > 0)
		{
			const int G = F.Int(0, Count - 1);
			if (!M.Price[G]) { M.Price[G] = F.Int(Goods[G].Lo, Goods[G].Hi); Left--; }
		}
		for (int G = 0; G < Count; G++)
		{
			bool HasNews = false; for (const News& X : M.Items) HasNews |= X.Good == G;
			if (M.Price[G] && !HasNews && Raided(Seed, G % 3, Day)) M.Price[G] = Round(M.Price[G] * 1.6);
		}
		return M;
	}

	void State::Begin(uint32_t InSeed)
	{
		*this = State(); Seed = InSeed;
		Held.assign(Goods.size(), 0); Cost.assign(Goods.size(), 0);
		Now = MarketFor(Seed, Day, At);
	}
	int State::Used() const { int S = 0; for (int V : Held) S += V; return S; }
	int State::MaxBuy(int G) const { return Now.Price[G] ? (int)std::min<int64_t>(Free(), Cash / Now.Price[G]) : 0; }
	bool State::Buy(int G, int N)
	{
		if (N < 1 || N > MaxBuy(G)) return false;
		const int64_t P = Now.Price[G];
		Cash -= P * N; Cost[G] = (Cost[G] * Held[G] + (double)P * N) / (Held[G] + N); Held[G] += N; return true;
	}
	bool State::Sell(int G, int N)
	{
		const int64_t P = Now.Price[G];
		if (!P || N < 1 || N > Held[G]) return false;
		Cash += P * N; Profit += (int64_t)std::floor((P - Cost[G]) * N + 0.5);
		Heat = std::min(100.0, Heat + std::min(18.0, 2 + std::log10(1 + P * N / 1000.0) * 5));
		Held[G] -= N; if (!Held[G]) Cost[G] = 0; return true;
	}
	bool State::Travel(int To)
	{
		if (Day >= Days || To < 0 || To >= (int)Places.size()) return false;
		const bool LayLow = To == At;
		Day++; Debt = (int64_t)std::floor(Debt * 1.1 + 1e-6); Bank = (int64_t)std::floor(Bank * 1.05); At = To; Borrowed = false;
		Heat = std::max(0.0, Heat - (LayLow ? 35 : 6)); if (LayLow) Health = std::min(100, Health + 15);
		Now = MarketFor(Seed, Day, At); return true;
	}
	bool State::Deposit(int64_t N) { if (!Places[At].Bank || N < 1 || N > Cash) return false; Cash -= N; Bank += N; return true; }
	bool State::Withdraw(int64_t N) { if (!Places[At].Bank || N < 1 || N > Bank) return false; Bank -= N; Cash += N; return true; }
	bool State::Repay(int64_t N) { if (!Places[At].Shark || N < 1 || N > std::min(Cash, Debt)) return false; Cash -= N; Debt -= N; return true; }
	bool State::Borrow(int64_t N) { if (!Places[At].Shark || N < 1 || N > MaxBorrow()) return false; Cash += N; Debt += N; Borrowed = true; return true; }
	void State::Busted() { std::fill(Held.begin(), Held.end(), 0); std::fill(Cost.begin(), Cost.end(), 0.0); Cash -= Cash / 4; HasGun = false; Heat = 0; Health = std::max(Health, 50); }
	void State::Wasted() { Cash -= Cash / 10; Health = 100; Heat = std::max(0.0, Heat - 30); }

	std::string State::Save() const
	{
		std::ostringstream O; O.precision(17);
		O << "ct1 " << Seed << ' ' << Day << ' ' << Days << ' ' << At << ' ' << Coat << ' ' << Health << ' ' << Cash << ' ' << Bank << ' ' << Debt << ' ' << Profit << ' ' << Heat << ' ' << Borrowed << ' ' << HasGun << ' ' << Held.size();
		for (size_t I = 0; I < Held.size(); I++) O << ' ' << Held[I] << ' ' << Cost[I];
		return O.str();
	}
	bool State::Load(const std::string& Text)
	{
		std::istringstream I(Text); std::string Tag; size_t N = 0; State S;
		I >> Tag >> S.Seed >> S.Day >> S.Days >> S.At >> S.Coat >> S.Health >> S.Cash >> S.Bank >> S.Debt >> S.Profit >> S.Heat >> S.Borrowed >> S.HasGun >> N;
		if (!I || Tag != "ct1" || N != Goods.size() || S.At < 0 || S.At >= (int)Places.size()) return false;
		S.Held.resize(N); S.Cost.resize(N); for (size_t K = 0; K < N; K++) I >> S.Held[K] >> S.Cost[K];
		if (!I) return false;
		S.Now = MarketFor(S.Seed, S.Day, S.At); *this = S; return true;
	}
}
