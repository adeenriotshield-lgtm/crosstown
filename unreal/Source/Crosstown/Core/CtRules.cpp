#include "CtRules.h"
#include <array>
#include <sstream>

namespace Ct
{
	const std::vector<Good> Goods = {
		{"Cocaine", 15000, 29000, Up, ""}, {"Heroin", 5500, 13000, Up, ""}, {"MDA", 1500, 4400, None, ""},
		{"Acid", 1000, 4400, Down, "A basement lab flooded the block with cheap acid."}, {"PCP", 1000, 2500, None, ""}, {"Shrooms", 630, 1300, None, ""},
		{"Opium", 540, 1250, Up, ""}, {"Hashish", 480, 1280, Down, "A freighter from Tangier just unloaded. Hashish is going for nothing."},
		{"Weed", 315, 890, Down, "A boat slipped past the Coast Guard. Weed has bottomed out."}, {"Peyote", 220, 700, None, ""},
		{"Speed", 90, 250, Up, ""}, {"Ludes", 11, 60, Down, "Somebody cleaned out a pharmacy. Ludes are dirt cheap."}};
	struct ClassicGood { int G, Lo, Hi, Step; };
	static const std::vector<ClassicGood> ClassicGoods = {{0, 16000, 28000, 1}, {1, 5000, 12000, 1}, {3, 1000, 4400, 100}, {8, 330, 750, 10}, {10, 70, 220, 10}, {11, 10, 50, 10}};
	struct ClassicNews { int Die, G, Dir, Lo, Hi; const char* Text; };
	static const std::vector<ClassicNews> ClassicEvents = {
		{1, 11, -1, 20, 20, "Rival dealers are dumping cheap ludes."}, {2, 8, -1, 122, 122, "Weed prices have bottomed out."}, {3, 1, -1, 850, 1999, "Pushers are selling heroin cheap."},
		{4, 1, 1, 18000, 42999, "Addicts are paying anything for heroin."}, {5, 1, 1, 18000, 42999, "Addicts are paying anything for heroin."},
		{6, 0, 1, 80000, 139999, "Cops made a big coke bust. Prices are outrageous."}, {7, 0, 1, 80000, 139999, "Cops made a big coke bust. Prices are outrageous."}, {17, 3, -1, 250, 799, "The market is flooded with homemade acid."}};
	static const int ClassicFinds[] = {11, 10, 8, 3, 1};
	const std::vector<Place> Places = {
		{"Boyle Heights", 10, 7, 12, {"shark", "bank", "stash", "courts"}}, {"Hollywood", 5, 8, 12, {"pub", "bags"}}, {"Griffith Park", 15, 6, 12, {"track", "kitchen", "shop"}},
		{"Downtown", 90, 4, 10, {"office", "doctor", "shop"}}, {"Santa Monica", 20, 6, 12, {"casino", "burgers"}}, {"Venice", 70, 4, 11, {"gym", "guns"}},
		{"Westwood", 50, 6, 12, {"college", "doctor", "shop"}}, {"Long Beach", 20, 6, 12, {"homes", "alley", "lab"}}};
	const std::vector<Gun> Guns = {{"Ruger", 2900, 4}, {"Beretta", 3000, 5}, {"Saturday Night Special", 3100, 7}, {".38 Special", 3500, 9}};
	const std::vector<Skill> Skills = {{"Strength"}, {"Toughness"}, {"Agility"}, {"Smarts"}, {"Charm"}};
	const std::vector<Start> Starts = {{"Boxer", "Strength 2, Toughness 1", {2, 1, 0, 0, 0}}, {"Bike courier", "Agility 3", {0, 0, 3, 0, 0}}, {"College dropout", "Smarts 3", {0, 0, 0, 3, 0}}, {"Smooth talker", "Charm 3", {0, 0, 0, 0, 3}}};
	const std::vector<Job> Jobs = {{"Mailroom", 0, 400}, {"Clerk", 2, 1200}, {"Analyst", 4, 4000}, {"Broker", 6, 12000}, {"Partner", 9, 40000}};
	const std::vector<Home> Homes = {{"Rented room", 0, 3, 0}, {"Studio", 25000, 4, 5}, {"Loft", 150000, 5, 10}, {"Penthouse", 1000000, 6, 20}};
	const std::vector<Bag> Bags = {{"Hidden lining", 10, 2000, 0, "Sewn in by a man who asks nothing."}, {"Cargo pants", 15, 9000, 0, "Eleven pockets. You will lose your keys."}, {"Backpack", 25, 35000, 0.03, "You look like a student. Sort of."},
		{"Rolling suitcase", 40, 140000, 0.07, "One wheel squeaks. It is always that wheel."}, {"Cargo bike", 60, 450000, 0.05, "It fits on the Metro. People have opinions."}};
	const std::vector<Cop> Cops = {{"Officer Hardass", "deputy", "deputies", 4, 3, 30, 30, 2, 7, 5}, {"Officer Bob", "deputy", "deputies", 15, 4, 30, 20, 4, 9, 5}, {"Agent Smith", "agent", "agents", 50, 6, 20, 20, 6, 12, 9}};
	const std::vector<Stock> Stocks = {
		{"City Index", 200, 0.012, 0.006, 0.012, "Steady", "", ""}, {"Palmview Realty", 240, 0, 0, 0.035, "Calm", "sells a whole hillside", "finds out the hillside moves"},
		{"Taco Meridian", 120, 0, 0, 0.05, "Medium", "opens its two hundredth truck", "recalls the green sauce"}, {"Cedar Labs", 160, 0, 0, 0.065, "Medium", "gets its pill approved", "learns what the pill does"},
		{"Swellco Surf", 110, 0, 0, 0.075, "Medium", "signs the world champion", "loses a warehouse to the tide"}, {"Starlot Pictures", 150, 0, 0, 0.095, "Risky", "has the number one movie", "releases the sequel"},
		{"Voltera Motors", 210, 0, 0, 0.115, "Risky", "shows a car that parks itself", "cannot find a car that parked itself"}, {"Hypehouse Media", 180, 0, 0, 0.15, "Wild", "goes viral on purpose", "goes viral by accident"}};
	const std::vector<Crew> Crews = {{"Night Herons", 0x1f5fbf, {0, 3}}, {"Velvet Coyotes", 0xa8327e, {1, 2, 6}}, {"Saltwater Union", 0x0f8b8d, {4, 5, 7}}};
	const std::vector<Errand> Errands = {{Agi, "Carry a package"}, {Str, "Collect a debt"}, {Smarts, "Keep the books"}};
	const std::vector<Lab> Labs = {{"Hot plate", 3000, 2, 2}, {"Back room lab", 15000, 3, 3}, {"Warehouse lab", 75000, 4, 4}};
	const std::vector<Method> Methods = {{"Rush", 1, 0.3, 0}, {"Normal", 2, 0.16, 0.4}, {"Careful", 3, 0.08, 0.8}};
	const std::vector<Base> Bases = {{"Sunleaf", 150, 0}, {"Glowcap", 1100, 3}, {"Moonrock", 4200, 7}};
	const char* const Mixers[8] = {"Lavender", "Cold brew", "Hot sauce", "Edible glitter", "Fizz candy", "Honey", "Blue syrup", "Eucalyptus"};
	const char* const Traits[14] = {"Mellow", "Jittery", "Spicy", "Sparkly", "Fizzy", "Golden", "Loud", "Cool", "Electric", "Dreamy", "Volcanic", "Frosted", "Royal", "Cursed"};
	static const int PartCost[11] = {300, 1800, 7000, 60, 80, 90, 140, 70, 220, 90, 110};
	static const double TraitValue[14] = {0.1, 0.05, 0.14, 0.18, 0.1, 0.22, 0.08, 0.15, 0.4, 0.38, 0.45, 0.32, 0.55, -0.35};
	static const std::map<int, int> React = {{1, 9}, {10, 2}, {104, 8}, {109, 13}, {205, 10}, {207, 13}, {309, 12}, {306, 8}, {402, 10}, {400, 13}, {513, 12}, {501, 5}, {600, 13}, {603, 8}, {703, 11}, {708, 11}}; // mixer * 100 + trait, and what it becomes
	static const char* const Chatter[10] = {
		"The lady next to you says, \"Nobody takes the Metro. That is why I like it.\"", "Somebody is playing \"Take Five\" on a bucket. He is on six.", "The lady next to you says, \"You look like my nephew. He is also no good.\"",
		"A seagull rides two stops and gets off like it had a meeting.", "A man hands you his screenplay. It is about a man handing out his screenplay.", "Everybody on the train is looking at the traffic below, and smiling.",
		"The lady next to you says, \"Nice coat. Roomy.\"", "The announcement says something. Nobody will ever know what.", "A man sells you a battery. You did not need a battery.", "The lady next to you says, \"I would never carry that much in one trip.\""};
	// where each skill is trained, and the price for each session at level 0
	static int TrainCost(const std::string& Where, int K)
	{
		if (Where == "gym") return K == Str || K == Tough ? 150 : -1;
		if (Where == "courts") return K == Agi ? 0 : -1;
		if (Where == "track") return K == Tough ? 0 : -1;
		if (Where == "college") return K == Smarts ? 300 : -1;
		if (Where == "pub") return K == Charm ? 200 : -1;
		return -1;
	}

	/* ---------- numbers and words ---------- */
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
	static double Round(double X) { return std::floor(X + 0.5); }
	static std::string Num(int64_t N) { return std::to_string(N); }
	static std::string Commas(int64_t N)
	{
		std::string S = std::to_string(N < 0 ? -N : N); for (int I = (int)S.size() - 3; I > 0; I -= 3) S.insert((size_t)I, ","); return S;
	}
	std::string Usd(double N) { const int64_t V = (int64_t)Round(std::fabs(N)); return (N < 0 && V ? "-$" : "$") + Commas(V); }
	std::string Low(const std::string& Name)
	{
		std::string L = Name, U = Name; for (char& C : L) if (C >= 'A' && C <= 'Z') C = (char)(C + 32); for (char& C : U) if (C >= 'a' && C <= 'z') C = (char)(C - 32);
		return U == Name ? Name : L;
	}
	template <class T> static bool In(const std::vector<T>& L, const T& X) { return std::find(L.begin(), L.end(), X) != L.end(); }

	/* ---------- questions ---------- */
	std::vector<int> State::AllGoods() const
	{
		if (Classic) return {0, 1, 3, 8, 10, 11};
		std::vector<int> L; for (int I = 0; I < 12 + (int)Mixes.size(); I++) L.push_back(I); return L;
	}
	std::string State::Name(int G) const { return G >= MixFrom ? Mixes[G - MixFrom].Name : Goods[G].Name; }
	int State::Lo(int G) const { if (G >= MixFrom) return Mixes[G - MixFrom].Lo; if (Classic) for (const auto& C : ClassicGoods) if (C.G == G) return C.Lo; return Goods[G].Lo; }
	int State::Hi(int G) const { if (G >= MixFrom) return Mixes[G - MixFrom].Hi; if (Classic) for (const auto& C : ClassicGoods) if (C.G == G) return C.Hi; return Goods[G].Hi; }
	bool State::Has(const std::string& S) const
	{
		if (Classic && S != "shark" && S != "bank" && S != "stash") return false;
		return S == "crew" || S == "talk" || In(Places[At].Services, S);
	}
	int State::BagRoom() const { int N = 0; for (int I : BagsOwned) N += Bags[I].N; return N; }
	double State::RunOdds() const { if (Classic) return 0.5; double S = 0; for (int I : BagsOwned) S += Bags[I].Slow; return 0.6 + Lv[Agi] * 0.03 - S; }
	int64_t State::StockValue() const { int64_t V = 0; for (const auto& X : Port.L) V += (int64_t)X.second * StockPrice(X.first); return V; }
	int64_t State::Worth() const // goods valued at what they cost
	{
		double A = 0, B = 0, C = 0; for (const auto& X : Inv.L) A += X.second * Cost.Get(X.first); for (const auto& X : Stash.L) B += X.second * StashCost.Get(X.first); for (const auto& X : Parts.L) C += X.second * PartCost[X.first];
		return (int64_t)Round(Net() + A + B + (Batch.On ? Batch.N * Batch.Cost : 0) + C);
	}
	int64_t State::SellPrice(int G) const { return (int64_t)Round(Price(G) * (1 + (Fresh.count(G) ? 0 : Lv[Charm] * 0.015))); }
	int State::MaxBuy(int G) const { return Price(G) && G < MixFrom ? (int)std::min<int64_t>(Free(), std::max<int64_t>(0, Cash) / Price(G)) : 0; }
	int State::MaxSell(int G) const { return G >= MixFrom && Price(G) ? std::min(Inv.Get(G), Demand()) : Inv.Get(G); }
	int State::MaxBorrow() const { return Borrowed ? 0 : Classic ? 5000 : (int)std::max<int64_t>(0, std::min<int64_t>(5000, 25000 - Debt)); }
	int64_t State::TrainPrice(const std::string& Where, int K) const { const int P = TrainCost(Where, K); return P < 0 ? -1 : (int64_t)P * (Lv[K] + 1); }
	const Job& State::JobNow() const { int B = 0; for (int I = 0; I < (int)Jobs.size(); I++) if (Lv[Smarts] >= Jobs[I].Need) B = I; return Jobs[B]; }
	int64_t State::Scaled(double Pct, int Min) const { return std::max<int64_t>(Min, std::min<int64_t>(BetMax, (int64_t)Round((double)std::max<int64_t>(0, Net()) * Pct / 100) * 100)); }
	int State::GunPrice(int I) const { return (int)Round(Ct::Guns[I].Price * (Karma <= -20 ? 0.7 : 1)); }
	int64_t State::TipPrice() const { return std::max<int64_t>(500, (int64_t)Round((double)std::max<int64_t>(0, Net()) * 0.01 / 100) * 100); }
	int64_t State::CrewPrice() const { Random X{Hash({(int64_t)Seed, Day, At, 9})}; return (int64_t)Round(X.Int(50, 150) * 1000 * (1 - Lv[Charm] * 0.04)); }
	int64_t State::DoctorPrice() const { return Classic ? 1000 : (int64_t)Round((MaxHp() - Health) * std::max(50.0, (double)std::max<int64_t>(0, Net()) * 0.0004)); }
	std::string State::KarmaName() const { return Karma >= 60 ? "Saint" : Karma >= 20 ? "Good egg" : Karma >= -19 ? "Neutral" : Karma >= -59 ? "Shady" : "Menace"; }
	std::string State::Rank(int64_t N) { return N >= 10000000 ? "King of Los Angeles" : N >= 3000000 ? "Kingpin" : N >= 1000000 ? "Millionaire" : N >= 400000 ? "Heavy hitter" : N >= 100000 ? "Connected" : N >= 25000 ? "Hustler" : N >= 1 ? "Small time" : "Broke"; }

	/* ---------- crews ---------- */
	int State::CrewAt(int Where) { for (int I = 0; I < 3; I++) if (In(Crews[I].Turf, Where)) return I; return 0; }
	int State::RaidedFor(int C, int OnDay) const // days left of a police raid. Some happen by themselves, some because you made a call
	{
		int Left = 0;
		for (int D = std::max(4, OnDay - 2); D <= OnDay; D++) if (Random{Hash({(int64_t)Seed, D, C, 811})}.Next() < 0.035) Left = D + 3 - OnDay;
		for (const Raid& X : Raids) if (X.Crew == C && OnDay >= X.Day && OnDay < X.Day + 4) Left = std::max(Left, X.Day + 4 - OnDay);
		return Left;
	}
	Deal State::DealNow() const // a friend's price: a small bundle of the crew's own goods
	{
		const int C = CrewAt(At), Rp = Rep[C]; Deal D; if (Classic || Rp < 25 || RaidedFor(C, Day)) return D;
		const double Cut = Rp >= 60 ? 0.55 : 0.65, Room = std::max(1000.0, Net() * 0.15);
		std::vector<int> Ids; for (int G = C; G < 12; G += 3) if ((Goods[G].Lo + Goods[G].Hi) / 2.0 * Cut <= Room) Ids.push_back(G);
		if (Ids.empty()) return D;
		D.Good = Ids[Random{Hash({(int64_t)Seed, Day, At, 821})}.Int(0, (int)Ids.size() - 1)]; D.Price = (int)Round((Goods[D.Good].Lo + Goods[D.Good].Hi) / 2.0 * Cut);
		D.N = std::min(20, std::max(1, (int)std::floor(Room / D.Price))); return D;
	}

	/* ---------- stocks: the whole history comes from the seed alone, starting ten days before the game ---------- */
	State::Quote State::QuoteOn(int I, int OnDay) const
	{
		static std::map<uint64_t, std::vector<Quote>> Walks;
		if (Walks.size() > 400) Walks.clear();
		std::vector<Quote>& W = Walks[((uint64_t)Seed << 8) | (uint64_t)I];
		if (W.empty())
		{
			const Stock& K = Stocks[I]; Random X{Hash({(int64_t)Seed, I, 911})}; double P = K.P; int Dir = 0, Left = 0;
			for (int D = -9; D <= 61; D++)
			{
				const double Turn = X.Next(), Len = X.Next(), G1 = X.Next(), G2 = X.Next(), G3 = X.Next(), G = (G1 + G2 + G3 - 1.5) * 2, E = X.Next(), Size = X.Next();
				Random City{Hash({(int64_t)Seed, D, 902})}; const double C = City.Next(), CS = City.Next();
				if (Left-- <= 0) { Dir = Turn < 0.4 ? 1 : Turn < 0.8 ? -1 : 0; Left = 2 + (int)std::floor(Len * 6); }
				double Rt = K.Drift + Dir * (K.Trend ? K.Trend : K.Vol * 0.35) + K.Vol * G; int N = 0;
				if (I && D > 1 && E < 0.07) { N = E < 0.035 ? 1 : -1; Rt = N * (0.08 + K.Vol * (1 + Size)); }
				if (D > 1 && C < 0.04) { const int S = C < 0.02 ? 1 : -1; Rt = S * (0.04 + 0.08 * CS) * (0.5 + 8 * K.Vol); N = S * 2; }
				P *= std::exp(Rt); W.push_back({std::max(2, (int)Round(P)), N});
			}
		}
		return W[(size_t)std::max(0, std::min((int)W.size() - 1, OnDay + 9))];
	}
	int64_t State::MaxShares(int I) const { const int64_t P = StockPrice(I); int64_t N = (int64_t)std::floor(Cash / (P * 1.01)); while (N > 0 && N * P + Fee(N * P) > Cash) N--; return std::max<int64_t>(0, N); }
	std::vector<News> State::StockNews() const
	{
		const int City = QuoteOn(0, Day).News; std::vector<News> L;
		if (std::abs(City) == 2) { L.push_back({-1, City > 0 ? 1 : -1, City > 0 ? "The whole market is rallying. Nobody is sure why, and nobody is asking." : "The whole market is falling. Everybody says they saw it coming."}); return L; }
		for (int I = 0; I < (int)Stocks.size(); I++) if (const int N = QuoteOn(I, Day).News) L.push_back({I, N, std::string(Stocks[I].Name) + " " + (N > 0 ? Stocks[I].UpText : Stocks[I].DownText) + "."});
		return L;
	}
	int State::Read(int I) const // an opinion about tomorrow, right more often than not
	{
		if (!Lv[Smarts] || Day >= Days) return 0;
		const int Real = QuoteOn(I, Day + 1).P >= StockPrice(I) ? 1 : -1;
		return Random{Hash({(int64_t)Seed, Day, I, 903})}.Next() < ReadOdds() ? Real : -Real;
	}

	/* ---------- the lab ---------- */
	std::vector<int> State::ShopParts(int Where) { if (Where == 2) return {0, 1, 2}; if (Where == 3) return {4, 6, 7, 9}; if (Where == 6) return {3, 5, 8, 10}; return {}; }
	int State::PartPrice(int I) const { return (int)Round(PartCost[I] * (0.75 + 0.6 * Random{Hash({(int64_t)Seed, Day, I, 831})}.Next())); }
	Mixed State::Mixing(int B, const std::vector<int>& M, const std::vector<int>* Knows)
	{
		Mixed O; O.T = {Bases[B].Trait};
		for (int K : M)
		{
			std::vector<int> Next;
			for (int X : O.T)
			{
				const int Id = K * 100 + X; const auto Hit = React.find(Id); int To = X;
				if (Hit != React.end()) { if (!In(O.Met, Id)) O.Met.push_back(Id); if (Knows && !In(*Knows, Id)) O.Unsure = true; else To = Hit->second; }
				if (!In(Next, To)) Next.push_back(To);
			}
			if (!In(Next, K)) Next.push_back(K);
			O.T = Next;
		}
		double V = 0; for (int K : O.T) V += TraitValue[K];
		O.X = 1 + V; return O;
	}
	int State::LovedAt(int Where) const { return Random{Hash({(int64_t)Seed, Where, 841})}.Int(0, 12); }
	int State::PacksFor(int B, const std::vector<int>& M, std::map<int, int>* Needs) const
	{
		std::map<int, int> N; N[B]++; for (int K : M) N[K + 3]++;
		if (Needs) *Needs = N;
		if (!LabLv) return 0;
		int P = Labs[LabLv - 1].Packs; for (const auto& X : N) P = std::min(P, Parts.Get(X.first) / X.second);
		return P;
	}
	int State::Demand() const // each neighborhood wants a limited amount of homemade product, and wants more every fourth day
	{
		const int Period = (Day - 1) / 4; const auto Sold = Sales.find(At * 1000 + Period);
		return std::max(0, 10 + Random{Hash({(int64_t)Seed, At, Period, 851})}.Int(0, 10) + (Rep[CrewAt(At)] >= 25 ? 5 : 0) - (Sold == Sales.end() ? 0 : Sold->second));
	}
	std::string State::Refusal(int G) const { return Rep[CrewAt(At)] <= -25 ? "crew" : (At == 1 || At == 3 || At == 6) && Mixes[G - MixFrom].Q < 1.75 ? "quality" : ""; }
	void State::PriceMixes()
	{
		for (int I = 0; I < (int)Mixes.size(); I++)
		{
			const Mix& M = Mixes[I]; const int G = MixFrom + I; Prices.erase(G); if (!Refusal(G).empty()) continue;
			Prices[G] = (int)Round((M.Lo + M.Hi) / 2.0 * (0.6 + 0.2 * M.Q) * (In(M.T, LovedAt(At)) ? 1.3 : 1) * (0.85 + 0.3 * Random{Hash({(int64_t)Seed, Day, At, M.B, 861})}.Next()));
		}
	}

	/* ---------- markets: a pure function of seed, day and place, so a tip about tomorrow is really true ---------- */
	Market State::MarketFor(int OnDay, int Where) const
	{
		Random X{Hash({(int64_t)Seed, OnDay, Where, 77})}; Market M;
		if (Classic)
		{
			for (const ClassicGood& G : ClassicGoods) M.P[G.G] = (int)Round((G.Lo + X.Next() * (G.Hi - G.Lo)) / G.Step) * G.Step;
			M.Die = OnDay == 1 ? 0 : (int)Round(X.Next() * 20);
			for (const ClassicNews& E : ClassicEvents) if (E.Die == M.Die) { M.P[E.G] = E.Lo == E.Hi ? E.Lo : X.Int(E.Lo, E.Hi); M.Items.push_back({E.G, E.Dir, E.Text}); }
			return M;
		}
		const Place& P = Places[Where];
		int N = X.Next() < 0.7 ? 1 : 0;
		if (N && X.Next() < 0.4) N = 2;
		if (N == 2 && X.Next() < 0.05) N = 3;
		if (OnDay == 1) N = 0;
		while (N > 0)
		{
			const int G = X.Int(0, 11); if (M.P.count(G)) continue;
			const Good& K = Goods[G];
			if (K.Kind == Up) { M.P[G] = X.Int(K.Lo, K.Hi) * 4; std::string L = K.Name; for (char& C : L) C = (char)tolower(C); M.Items.push_back({G, 1, X.Next() < 0.5 ? "Big " + L + " bust. Buyers are paying four times the usual." : "The block is dry. " + std::string(K.Name) + " is going for ridiculous money."}); N--; }
			else if (K.Kind == Down) { M.P[G] = std::max(1, (int)Round(X.Int(K.Lo, K.Hi) / 4.0)); M.Items.push_back({G, -1, K.DownText}); N--; }
		}
		int Left = X.Int(P.Min, P.Max) - (int)M.P.size();
		while (Left > 0) { const int G = X.Int(0, 11); if (!M.P.count(G)) { M.P[G] = X.Int(Goods[G].Lo, Goods[G].Hi); Left--; } }
		// a raided crew cannot supply its goods. Goods with their own news keep their price, so tips stay true
		for (int G = 0; G < 12; G++) if (M.P.count(G) && RaidedFor(G % 3, OnDay)) { bool bNews = false; for (const News& K : M.Items) bNews |= K.Good == G; if (!bNews) M.P[G] = (int)Round(M.P[G] * 1.6); }
		return M;
	}
	bool State::FindTip(Tip& Out)
	{
		std::vector<Tip> All;
		for (int D = Day + 1; D <= std::min(Days, Day + 3); D++) for (int A = 0; A < Stops(); A++) for (const News& N : MarketFor(D, A).Items)
		{
			bool bHad = false; for (const Tip& T : Tips) bHad |= T.Day == D && T.At == A && T.Good == N.Good;
			if (!bHad) All.push_back({D, A, N.Good, N.Dir});
		}
		if (All.empty()) return false;
		Out = All[Int(0, (int)All.size() - 1)]; return true;
	}
	std::string State::TipText(const Tip& T) const { return Name(T.Good) + " will be " + (T.Dir > 0 ? "sky-high" : "dirt cheap") + " in " + Places[T.At].Name + " on day " + Num(T.Day) + "."; }

	/* ---------- small changes ---------- */
	void State::Say(const std::string& Title, const std::string& Text, const char* Tone, const char* Art) { Event E; E.Kind = Event::Message; E.Title = Title; E.Text = Text; E.Tone = Tone; E.Art = Art; Q.push_back(E); }
	void State::AskFor(const char* Id, const std::string& Title, const std::string& Text, const std::string& Yes, const std::string& No, int64_t N, int I, const char* Art) { Event E; E.Kind = Event::Ask; E.Id = Id; E.Title = Title; E.Text = Text; E.Yes = Yes; E.No = No; E.N = N; E.I = I; E.Art = Art; Q.push_back(E); }
	void State::Add(int G, int N, double P) { const int Have = Inv.Get(G); Cost.Set(G, (Cost.Get(G) * Have + P * N) / (Have + N)); Inv.Set(G, Have + N); }
	void State::Take(int G, int N) { Inv.Set(G, Inv.Get(G) - N); if (Inv.Get(G) <= 0) { Inv.Drop(G); Cost.Drop(G); } }
	void State::AddHeat(double N) { if (!Classic) Heat = std::max(0.0, std::min(100.0, Heat + N)); }
	int State::RandomHeld(int Min) { std::vector<int> H; for (const auto& X : Inv.L) if (X.second >= Min) H.push_back(X.first); return H.empty() ? -1 : H[Int(0, (int)H.size() - 1)]; }
	void State::Die(const std::string& How, bool bFinal)
	{
		if (!bFinal && Karma >= 60) // a saint gets one more chance, and it costs the halo
		{
			AddKarma(-60); Health = (MaxHp() + 1) / 2; Fight = {}; Q.clear();
			Say("Somebody pulls you out", "You wake up on a kitchen table in a stranger's apartment. \"You helped my brother once,\" she says. You lose 60 karma, but you are alive.", "good", "halo"); return;
		}
		Health = std::max(0, Health); Over.On = Over.Dead = true; Over.How = How; Over.Net = Net(); Fight = {}; Q.clear(); Hist.push_back(Net());
	}

	/* ---------- setup and travelling ---------- */
	void State::Begin(uint32_t InSeed, bool bClassic, int InDays, const std::vector<int>& Learned, bool bPick, int From)
	{
		*this = State(); Seed = InSeed; Classic = bClassic; Days = InDays; At = From; R = Hash({(int64_t)Seed, 5}); Debt = Classic ? 5000 : 5500;
		if (!Classic) { Known = Learned; Energy = MaxEnergy(); if (bPick) { Event E; E.Kind = Event::Pick; E.Title = "Who were you before this?"; Q.push_back(E); } }
		Arrive(); Hist.push_back(Worth());
	}
	void State::Arrive(Market* Out)
	{
		const Market M = MarketFor(Day, At);
		Prices = M.P; Items = M.Items; Borrowed = false; if (!Classic) { Fresh.clear(); PriceMixes(); }
		Seen[At] = {Day, M.P}; Tips.erase(std::remove_if(Tips.begin(), Tips.end(), [this](const Tip& T) { return T.Day < Day; }), Tips.end());
		if (Out) *Out = M;
	}
	void State::DoTravel(int To)
	{
		Day++; Debt = (int64_t)std::floor(Debt * (1 + DebtRate()) + 1e-6); Bank = (int64_t)std::floor(Bank * (Classic ? 1.06 : 1.05));
		const bool bLayLow = To == At; At = To;
		if (!Classic) { AddHeat(bLayLow ? -35 : -6); Health = std::min(MaxHp(), Health + (bLayLow ? 15 : 0) + Homes[HomeAt].Heal); Energy = MaxEnergy(); }
		Market M; Arrive(&M); Hist.push_back(Worth());
		if (Classic) ClassicEvent(M.Die); else ModernEvent(bLayLow);
	}
	void State::Risk() { AskFor("risk", "Smells like good stuff", "Somebody left weed on the seat. It smells a little like weedkiller. Smoke it?", "Smoke it", "Leave it", 0, 0, "risk"); }
	void State::ClassicEvent(int D)
	{
		if (D == 8) { const int64_t Lost = Cash - 2 * (Cash / 3); Cash -= Lost; Say("Mugged on the Metro", "They got " + Usd((double)Lost) + " before the doors closed.", "bad", "mug"); }
		if (D >= 9 && D <= 11 && Carried() >= 50) { static const int N[] = {1, 3, 4}; StartFight(0, N[Int(0, 2)]); }
		if ((D == 12 || D == 13) && Cash >= 500 && Free() >= 5) { static const char* const N[] = {"Beretta", "Saturday Night Special", ".44 Magnum"}; AskFor("cgun", "Want to buy a gun?", std::string("A guy has a ") + N[Int(0, 2)] + " for $400. It takes 5 pockets.", "Buy it", "Pass", 0, 0, "gun"); }
		if (D == 14) Risk();
		if (D == 15 && Cash >= 300) AskFor("coat", "Bigger trench coat?", "Ten more pockets for $200.", "Buy it", "Pass", 200, 10, "coat");
		if (D == 16 && Free() >= 8)
		{
			const int G = ClassicFinds[Int(0, 4)], N = Int(1, 7); Add(G, N, 0);
			Say("Found on the train", "A dead dude on the last car was holding " + Num(N) + " " + Low(Name(G)) + ". Now you are.", "good", "find");
		}
	}
	void State::ModernEvent(bool bLayLow)
	{
		const Place& P = Places[At];
		if (Debt > 0 && Day >= 12) // the loan shark's patience
		{
			if (!Warned) { Warned = true; Say("A message from the shark", "He would like his money. After today he sends people instead of messages.", "bad", "shark"); return; }
			if (F() < (Karma <= -20 ? 0.1 : 0.2)) // even collectors are careful around a menace
			{
				const int64_t Grab = std::min<int64_t>((int64_t)std::floor(Cash * 0.25), Debt); Cash -= Grab; Debt -= Grab; Health -= 15;
				if (Health <= 0) { Die("The loan shark collected."); return; }
				Say("Collectors", "They took " + Usd((double)Grab) + " toward your debt and 15 health for the trouble.", "bad", "shark"); return;
			}
		}
		const int C = CrewAt(At), R0 = Rep[C]; // whose street is this?
		if (Batch.On && Heat > 60 && Rep[2] < 25 && F() < 0.1) { Batch = {}; Say("Police found your lab", "They took the whole batch. They left the equipment, and a card.", "bad", "stash"); return; }
		if (R0 <= -25 && Cash >= 200 && F() < (R0 <= -60 ? 0.4 : 0.22))
		{
			const int64_t N = std::min(Cash, Scaled(0.05, 300));
			AskFor("toll", std::string("The ") + Crews[C].Name + " are waiting", "\"You have some nerve coming here.\" There is a toll for people they do not like: " + Usd((double)N) + ".", "Pay the toll", "Push through", N, C, "mug"); return;
		}
		// police: weight rises with heat and local police presence, and needs something to find
		double Chance = 0.02 + Heat * 0.005 * (0.5 + P.Cops / 100.0);
		if (Carried() < 10) Chance *= 0.25;
		if (bLayLow) Chance *= 0.3;
		Chance *= 1 - Karma * 0.004;
		if (R0 >= 60) Chance *= 0.6; // family keeps a lookout
		if (F() < Chance) { const int L = std::min(2, CopRank); StartFight(L, Int(Cops[L].Min, Cops[L].Max)); return; }
		if (Stash.Sum() > 0 && F() < 0.02)
		{
			const auto Was = Stash.L; for (const auto& X : Was) { const int N = X.second / 2; if (N) Stash.Set(X.first, N); else { Stash.Drop(X.first); StashCost.Drop(X.first); } }
			Say("Stash raided", "Somebody found your spot in Boyle Heights. Half of everything there is gone.", "bad", "stash"); return;
		}
		if (std::abs(Karma) >= 40 && F() < 0.12)
		{
			const int64_t N = Scaled(0.03, 500);
			if (Karma < 0) { Cash += N; Say("They pay without being asked", "A shop owner sees you coming and hands over " + Usd((double)N) + ". He does not look you in the eye.", "good", "horns"); return; }
			if (F() < 0.5 && Coat < 200) { Coat += 10; Say("A gift from the tailor", "You fed his kids once. He sews ten more pockets into your coat and won't take a cent.", "good", "coat"); return; }
			Cash += N; Say("What goes around", "An envelope under your door: " + Usd((double)N) + ", and a note that says \"thank you\".", "good", "halo"); return;
		}
		if (F() < 0.09) { Moral(); return; }
		if (F() < 0.2) { Meet(); return; }
		if (F() > 0.5) { if (F() < 0.25) Say("On the train", Chatter[Int(0, 9)], "plain", "train"); return; }
		const double Roll = F() * 100;
		if (Roll < 12)
		{
			const int64_t Lost = (int64_t)std::floor((double)(Cash * Int(5, 20)) / 100);
			if (R0 >= 25) Say("Wrong passenger", std::string("A mugger picks you. A man with a ") + Crews[C].Name + " pin shakes his head once, and that is that.", "good", "mug");
			else if (Karma <= -20) Say("Wrong passenger", "A mugger picks you, sees who you are, and gets off at the next stop. It is not a station.", "good", "mug");
			else if (F() < Lv[Str] * 0.08 + std::max(0, Karma) * 0.005) Say("Wrong passenger", "A mugger picks you, takes a better look, and apologizes.", "good", "mug");
			else if (Lost > 0) { Cash -= Lost; Say("Mugged on the Metro", "They got " + Usd((double)Lost) + " before the doors closed.", "bad", "mug"); }
		}
		else if (Roll < 26)
		{
			const int N = Int(3, 7), G = RandomHeld(N);
			if (G >= 0 && F() < 0.5 - Karma * 0.005) { Take(G, N); Say("You run into a friend", "They are having a rough week. You hand over " + Num(N) + " " + Low(Name(G)) + ".", "plain", "friend"); }
			else if (Free() >= N) { const int H = Int(0, 11); Add(H, N, 0); Say("You run into a friend", "They owed you one. You get " + Num(N) + " " + Low(Name(H)) + ".", "good", "friend"); }
		}
		else if (Roll < 36)
		{
			const int N = Int(3, 7), G = RandomHeld(N);
			if (G >= 0 && F() < Lv[Agi] * 0.08) Say("Police dogs", "They chase you. You are faster than the dogs. The dogs seem hurt by it.", "good", "dog");
			else if (G >= 0) { Take(G, N); const int B = Int(3, 7); Say("Police dogs", "They chase you " + Num(B) + " blocks. You drop " + Num(N) + " " + Low(Name(G)) + " on the way.", "bad", "dog"); }
		}
		else if (Roll < 46)
		{
			const int N = Int(3, 7);
			if (Free() >= N) { const int H = Int(0, 11); Add(H, N, 0); Say("Found on the train", "A dead dude on the last car was holding " + Num(N) + " " + Low(Name(H)) + ". Now you are.", "good", "find"); }
		}
		else if (Roll < 52)
		{
			const int G = Inv.Get(8) > Inv.Get(7) ? 8 : 7;
			if (Inv.Get(G)) { const int N = std::min(Inv.Get(G), Int(2, 6)); Take(G, N); Say("Mom made brownies", "She found " + Num(N) + " " + Low(Name(G)) + " in your coat and thought it was oregano. The brownies were great.", "plain", "find"); }
		}
		else if (Roll < 56) Risk();
		else if (Roll < 74)
		{
			const int64_t Cst = std::max<int64_t>(200, (int64_t)Round((double)std::max<int64_t>(0, Net()) * 0.02 / 100) * 100);
			if (Cash >= Cst && Coat < 200) AskFor("coat", "Bigger trench coat?", "Ten more pockets for " + Usd((double)Cst) + ".", "Buy it", "Pass", Cst, 10, "coat");
		}
		else if (Roll < 84)
		{
			const int I = Int(0, 3); const int64_t Cst = (int64_t)Round(Ct::Guns[I].Price * 0.8);
			if (Cash >= Cst && Free() >= GunSpace && GunCount() < Crew + 2) AskFor("gun", "Want to buy a gun?", std::string("A guy has a ") + Ct::Guns[I].Name + " for " + Usd((double)Cst) + ", under shop price. It takes 4 pockets.", "Buy it", "Pass", Cst, I, "gun");
		}
		else { Tip T; if (FindTip(T)) { Tips.push_back(T); Say("Overheard on the train", TipText(T), "good", "train"); } }
	}

	/* ---------- choices that move karma ---------- */
	void State::Moral()
	{
		const int K = Int(0, 3); const int64_t N = Scaled(0.005, 20);
		if (K == 0 && Cash >= N) return AskFor("beggar", "Spare anything?", "A man on the platform with a cardboard sign and a very old dog. " + Usd((double)N) + " would sort them out for a while.", "Give " + Usd((double)N), "Walk past", N, 0, "dog");
		if (K == 1) { const int64_t W = Scaled(0.03, 300); return AskFor("wallet", "A lost wallet", "Fat, brown, on the seat beside you. " + Usd((double)W) + " inside, and an address.", "Return it", "Keep the " + Usd((double)W), W, 0, "wallet"); }
		if (K == 2) return AskFor("kid", "Someone is being followed", "Two men are trailing a kid through the car. Nobody else looks up.", "Step in", "Look away", 0, 0, "mug");
		AskFor("rent", "Wrong envelope", "A courier hands you $400 in cash and hurries off. It is somebody's rent. It is not yours.", "Run after him", "Take the $400", 0, 0, "wallet");
	}
	void State::Answer(const Event& E, bool bYes)
	{
		const auto Moved = [this](int K, const char* Title, const char* Text) { AddKarma(K); Say(Title, std::string(Text) + " Karma " + (K > 0 ? "up " : "down ") + Num(std::abs(K)) + ".", K > 0 ? "good" : "bad", K > 0 ? "halo" : "horns"); };
		if (E.Id == "beggar") { if (bYes) { Cash -= E.N; Moved(8, "You gave", "The dog wags. It seems to take real effort."); } else Moved(-2, "You walked past", "The dog watches you all the way to the stairs."); }
		if (E.Id == "wallet") { if (bYes) Moved(12, "You returned it", "A grandmother opens the door and will not let you leave without soup."); else { Cash += E.N; Moved(-12, "You kept it", "There was a photo in there too. You try not to think about it."); } }
		if (E.Id == "kid")
		{
			if (!bYes) Moved(-6, "You looked away", "The kid gets off at the next stop. So do they.");
			else if (F() < 0.5 + Lv[Str] * 0.05) Moved(12, "You stepped in", "They look at you, look at each other, and remember they are late for something.");
			else { Health = std::max(1, Health - 12); Moved(15, "You stepped in", "You take a few punches, but the kid gets away. Health down."); }
		}
		if (E.Id == "toll")
		{
			if (bYes) { Cash -= E.N; Respect(E.I, 4); Say("You paid", "They count it in front of you, slowly. Then they step aside.", "plain", "mug"); }
			else if (F() < 0.3 + Lv[Str] * 0.06) { Respect(E.I, 10); Say("You walked through them", "Nobody expected that, including you. Respect up 10.", "good", "mug"); }
			else { Health = std::max(1, Health - 20); int V = 0; const auto Was = Inv.L; for (const auto& X : Was) { const int W = (int)std::ceil(X.second * 0.25); V += W; Take(X.first, W); } Say("That went badly", "You lose 20 health" + (V ? " and " + Num(V) + " goods" : std::string()) + ".", "bad", "mug"); }
		}
		if (E.Id == "rent") { if (bYes) Moved(8, "You caught up with him", "Three blocks and a flight of stairs. He nearly cries."); else { Cash += 400; Moved(-8, "You took the money", "Somewhere across town, a landlord is knocking on a door."); } }
		if (!bYes) return;
		if (E.Id == "coat") { Cash -= E.N; Coat += E.I; }
		if (E.Id == "cgun") { Cash -= 400; Coat -= 5; Guns.Set(0, Guns.Get(0) + 1); }
		if (E.Id == "gun") { Cash -= E.N; Guns.Set(E.I, Guns.Get(E.I) + 1); }
		if (E.Id == "doctor") { Cash -= DoctorPrice(); Health = MaxHp(); }
		if (E.Id == "risk") Die("It was weedkiller. You saw some wonderful things, briefly.", true);
	}

	/* ---------- conversations ---------- */
	void State::Meet()
	{
		const std::vector<Story>& All = Stories();
		const auto Open = [&]
		{
			std::vector<int> L;
			for (int I = 0; I < (int)All.size(); I++)
			{
				const Story& T = All[I]; if (In(Told, I) || (!T.At.empty() && !In(T.At, At)) || (T.Debt && Debt <= 0)) continue;
				if (*T.After) { const auto X = Flags.find(T.After); if (X == Flags.end() || Day < X->second + T.Wait) continue; }
				L.push_back(I);
			}
			return L;
		};
		std::vector<int> Ids = Open();
		if (Ids.empty()) { Told.erase(std::remove_if(Told.begin(), Told.end(), [&](int I) { return !*All[I].After; }), Told.end()); Ids = Open(); } // heard them all: strangers start over
		std::vector<int> Back; for (int I : Ids) if (*All[I].After) Back.push_back(I); // people you already know come first
		if (!Back.empty()) Ids = Back;
		const int I = Ids[Int(0, (int)Ids.size() - 1)]; Told.push_back(I);
		Event E; E.Kind = Event::Talk; E.Id = All[I].Id; E.Story = I; E.N = Scaled(All[I].Pct, All[I].Min); Q.push_back(E);
	}
	bool State::CanChoose(const Choice& C, int64_t N) const
	{
		if (C.Pay && Cash < (int64_t)Round(C.Pay * N)) return false;
		return C.NeedSkill < 0 || (C.NeedSkill == 5 ? Karma : Lv[C.NeedSkill]) >= C.Need;
	}
	bool State::Gain(int K) // one training session's worth
	{
		if (Lv[K] >= MaxSkill) return false;
		if (++Xp[K] < Need(Lv[K])) return false;
		Xp[K] = 0; Lv[K]++; if (K == Tough) Health += 10; return true;
	}
	bool State::TalkTo(int I)
	{
		Event& E = Q.front(); const StoryNode& D = NodeOf(E);
		if (D.Choices.empty()) { Q.erase(Q.begin()); return true; }
		if (I < 0 || I >= (int)D.Choices.size() || !CanChoose(D.Choices[I], E.N)) return false;
		const Choice& C = D.Choices[I]; const auto Way = [](int N) { return (N > 0 ? "up " : "down ") + Num(std::abs(N)); };
		E.Sum.clear(); E.Said = C.Text;
		if (C.Pay) { const int64_t P = (int64_t)Round(C.Pay * E.N); Cash -= P; E.Sum.push_back("Paid " + Usd((double)P)); }
		E.Node = C.Roll ? (F() < Odds(C) ? C.Ok : C.No) : C.Go;
		const StoryNode& X = NodeOf(E);
		if (X.Cash) { const int64_t V = X.Cash > 0 ? (int64_t)Round(X.Cash * E.N) : -std::min(Cash, (int64_t)Round(-X.Cash * E.N)); Cash += V; if (V) E.Sum.push_back((V > 0 ? "Gained " : "Lost ") + Usd(std::fabs((double)V))); }
		if (X.Karma) { AddKarma(X.Karma); E.Sum.push_back("Karma " + Way(X.Karma)); }
		if (X.Xp >= 0) { const std::string K = Skills[X.Xp].Name; const bool bUp = Gain(X.Xp); E.Sum.push_back(bUp ? K + " is now " + Num(Lv[X.Xp]) : K + " practice"); }
		if (X.Hp) { const int Was = Health; Health = std::max(1, std::min(MaxHp(), Health + X.Hp)); if (Health != Was) E.Sum.push_back("Health " + Way(Health - Was)); }
		if (X.Heat) { const double Was = Heat; AddHeat(X.Heat); if (const int V = (int)Round(Heat - Was)) E.Sum.push_back("Heat " + Way(V)); }
		if (X.Debt && Debt) { const int64_t V = (int64_t)Round(Debt * X.Debt); Debt += V; E.Sum.push_back(std::string("Debt ") + (V > 0 ? "up " : "down ") + Usd(std::fabs((double)V))); }
		if (X.Coat) { Coat += X.Coat; E.Sum.push_back(Num(X.Coat) + " more pockets"); }
		if (X.Crew) { const int V = std::min(X.Crew, 10 - Crew); Crew += V; if (V) E.Sum.push_back(Num(V) + (V > 1 ? " runners join you" : " runner joins you")); }
		if (X.Goods)
		{
			const int V = std::min(X.Goods, Free()); std::vector<int> Ids; for (int G = 0; G < 12; G++) if (Goods[G].Hi < 4500) Ids.push_back(G);
			const int G = Ids[Int(0, (int)Ids.size() - 1)]; if (V) { Add(G, V, 0); E.Sum.push_back("Got " + Num(V) + " " + Low(Name(G))); } else E.Sum.push_back("No pockets free to take it");
		}
		if (X.Lose) { int V = 0; const auto Was = Inv.L; for (const auto& K : Was) { const int W = (int)std::ceil(K.second * X.Lose); V += W; Take(K.first, W); } E.Sum.push_back(V ? "Lost " + Num(V) + " goods" : "Your pockets were empty anyway"); }
		for (int K = 0; K < X.Tip; K++) { Tip T; if (FindTip(T)) { Tips.push_back(T); E.Sum.push_back("Tip: " + TipText(T)); } }
		if (*X.Flag) Flags[X.Flag] = Day;
		return true;
	}

	/* ---------- police ---------- */
	void State::StartFight(int L, int N)
	{
		Fight = {}; Fight.On = true; Fight.Lvl = L; Fight.Deputies = Fight.Start = N;
		Fight.Log.push_back(std::string(Cops[L].Name) + " and " + Num(N) + " " + (N == 1 ? Cops[L].Dep : Cops[L].Deps) + " are chasing you.");
	}
	void State::CopsFire()
	{
		const Cop& C = Cops[Fight.Lvl];
		if (Classic) { if (F() < 0.5) { Health -= 6; Fight.Log.push_back("They fire. You are hit."); } else Fight.Log.push_back("They fire and miss."); }
		else
		{
			const int N = 1 + Fight.Deputies; const double Atk = std::max(10, 80 + N * C.Dmg - C.Atk), Def = std::max(10, 100 - 5 * Crew) + 8 * Lv[Agi];
			const double A = F() * Atk, B = F() * Def;
			if (A > B)
			{
				int D = 0; for (int I = 0; I < N; I++) D += Int(0, C.Dmg - 1);
				D = std::max(1, (int)Round(D * 1.8));
				if (Crew > 0 && D >= Health)
				{
					Crew--; Health = MaxHp(); Fight.Log.push_back("They fire. One of your runners goes down.");
					int Extra = Used() - Capacity();
					while (Extra > 0 && Carried() > 0) { const int G = RandomHeld(), K = std::min(Extra, Inv.Get(G)); Take(G, K); Extra -= K; }
					const auto Was = Parts.L; for (const auto& X : Was) while (Extra > 0 && Parts.Get(X.first)) { Extra--; const int K = Parts.Get(X.first) - 1; if (K) Parts.Set(X.first, K); else Parts.Drop(X.first); }
				}
				else { Health -= D; Fight.Log.push_back("They fire. You lose " + Num(D) + " health."); }
			}
			else Fight.Log.push_back("They fire and miss.");
		}
		if (Health <= 0) { Health = 0; Die(std::string(C.Name) + " got you."); }
	}
	void State::DoFight(int Move)
	{
		const Cop& C = Cops[Fight.Lvl]; Fight.Log.clear();
		if (Move == Run)
		{
			if (F() < RunOdds()) { Fight.Done = "ran"; Fight.Log.push_back("You lost them in an alley."); AddHeat(5); }
			else { Fight.Log.push_back("You can't shake them."); CopsFire(); }
			return;
		}
		if (Move == Drop) { Inv = {}; Cost = {}; Parts = {}; Fight.Done = "dropped"; Fight.Log.push_back("You empty the coat into a storm drain. They lose interest."); AddHeat(-20); return; }
		bool bHit, bKill = true;
		if (Classic) bHit = F() < 0.5;
		else
		{
			int Bonus = Lv[Str] * 2, D = Int(0, 1 + Lv[Str]); // fists
			for (const auto& X : Guns.L) for (int J = 0; J < X.second; J++) { Bonus += Ct::Guns[X.first].Dmg; D += Int(0, Ct::Guns[X.first].Dmg - 1); }
			const double A = F() * (80 + Bonus), B = F() * std::max(10, 100 - C.Def - 5 * Fight.Deputies); bHit = A > B;
			if (bHit) { Fight.Hp -= std::max(1.0, D * 100.0 / (Fight.Deputies ? C.DArmor : C.Armor)); bKill = Fight.Hp <= 0; if (bKill) Fight.Hp = 100; }
		}
		if (bHit && bKill)
		{
			if (Fight.Deputies > 0) { Fight.Deputies--; AddKarma(-3); Fight.Log.push_back("You hit one. " + (Fight.Deputies ? Num(Fight.Deputies) + " " + (Fight.Deputies == 1 ? C.Dep : C.Deps) + " left." : std::string("Just ") + C.Name + " now.")); }
			else
			{
				const int64_t Loot = Classic ? Int(750, 1999) : Int(750, 1999) * (Fight.Lvl + 1) * 4;
				AddKarma(-10); Cash += Loot; Wins++; CopRank++; Fight.Done = "won"; AddHeat(25); Fight.Log.push_back(std::string(C.Name) + " is down. You find " + Usd((double)Loot) + " on the body."); return;
			}
		}
		else Fight.Log.push_back(bHit ? "You hit one, but they are still standing." : GunCount() ? "You fire and miss." : "You swing and miss.");
		CopsFire();
	}

	/* ---------- the one entry point ---------- */
	bool State::Act(const Action& A)
	{
		if (Over.On) return false;
		if (Fight.On)
		{
			if (A.T != "fight") return false;
			if (!Fight.Done.empty())
			{
				if (A.How != Leave) return false;
				const bool bWon = Fight.Done == "won"; Fight = {};
				if (bWon && Health < MaxHp() && Cash >= DoctorPrice() && DoctorPrice() > 0) AskFor("doctor", "A doctor who asks no questions", "Patched up to full health for " + Usd((double)DoctorPrice()) + ".", "Pay", "Walk it off", 0, 0, "doctor");
				return true;
			}
			if (A.How < Run || A.How > Drop || (A.How == Shoot && !GunCount() && Classic) || (A.How == Drop && (Classic || !Carried()))) return false;
			DoFight(A.How); return true;
		}
		if (!Q.empty())
		{
			if (A.T != "answer") return false;
			if (Q.front().Kind == Event::Talk) return TalkTo(A.I);
			const Event E = Q.front(); Q.erase(Q.begin());
			if (E.Kind == Event::Pick) { const Start& C = Starts[A.I >= 0 && A.I < (int)Starts.size() ? A.I : 0]; for (int K = 0; K < SkillCount; K++) if (C.Lv[K]) Lv[K] = C.Lv[K]; Who = C.Name; Health = MaxHp(); }
			if (E.Kind == Event::Ask) Answer(E, A.Yes);
			return true;
		}
		const int64_t N = A.N; const int G = A.G, M = (int)std::min<int64_t>(N, 1000000000);
		const bool bGood = G >= 0 && G < MixFrom + (int)Mixes.size();
		if (A.T == "buy")
		{
			if (!bGood || !Price(G) || N < 1 || N > MaxBuy(G)) return false;
			Cash -= (int64_t)Price(G) * N; Add(G, M, Price(G)); Trades++; if (!Classic) Fresh.insert(G); return true;
		}
		if (A.T == "sell")
		{
			if (!bGood) return false;
			const int64_t P = SellPrice(G); if (!P || N < 1 || N > MaxSell(G)) return false;
			if (!Classic)
			{
				const int C = CrewAt(At); if (G >= MixFrom) Sales[At * 1000 + (Day - 1) / 4] += M;
				else if (Rep[C] < 25 && Undercut != Day && G % 3 == C) { Undercut = Day; Respect(C, -2); }
			}
			const int64_t Made = (int64_t)Round((P - Cost.Get(G)) * N);
			Cash += P * N; Profit += Made; Trades++; if (Made > Best) { Best = Made; BestText = Num(N) + " " + Low(Name(G)) + " in " + Places[At].Name + ", day " + Num(Day); }
			AddHeat(std::min(18.0, 2 + std::log10(1 + P * N / 1000.0) * 5)); Take(G, M); return true;
		}
		if (A.T == "dump") { if (N < 1 || N > Inv.Get(G)) return false; Take(G, M); return true; }
		if (A.T == "travel") { if (Day >= Days || A.I < 0 || A.I >= Stops() || (A.I == At && Classic)) return false; DoTravel(A.I); return true; }
		if (A.T == "finish") { if (Day < Days) return false; Over = {true, false, "Time is up.", Net()}; Hist.push_back(Net()); return true; }
		if (A.T == "deposit") { if (!Has("bank") || N < 1 || N > Cash) return false; Cash -= N; Bank += N; return true; }
		if (A.T == "withdraw") { if (!Has("bank") || N < 1 || N > Bank) return false; Bank -= N; Cash += N; return true; }
		if (A.T == "repay") { if (!Has("shark") || N < 1 || N > std::min(Cash, Debt)) return false; Cash -= N; Debt -= N; if (!Debt) Warned = false; return true; }
		if (A.T == "borrow") { if (!Has("shark") || N < 1 || N > MaxBorrow()) return false; Cash += N; Debt += N; Borrowed = true; return true; }
		if (A.T == "stash")
		{
			if (!Has("stash") || N < 1 || N > Inv.Get(G)) return false;
			const int Old = Stash.Get(G); StashCost.Set(G, (StashCost.Get(G) * Old + Cost.Get(G) * M) / (Old + M)); Stash.Set(G, Old + M); Take(G, M); return true;
		}
		if (A.T == "unstash")
		{
			if (!Has("stash") || N < 1 || N > std::min(Stash.Get(G), Free())) return false;
			Add(G, M, StashCost.Get(G)); const int Left = Stash.Get(G) - M; if (Left) Stash.Set(G, Left); else { Stash.Drop(G); StashCost.Drop(G); } return true;
		}
		if (A.T == "gun") { if (!Has("guns") || A.I < 0 || A.I > 3 || Cash < GunPrice(A.I) || Free() < GunSpace || GunCount() >= Crew + 2) return false; Cash -= GunPrice(A.I); Guns.Set(A.I, Guns.Get(A.I) + 1); return true; }
		if (A.T == "sellgun") { if (!Has("guns") || !Guns.Get(A.I)) return false; Cash += GunPrice(A.I) / 2; const int Left = Guns.Get(A.I) - 1; if (Left) Guns.Set(A.I, Left); else Guns.Drop(A.I); return true; }
		if (A.T == "hire") { const int64_t P = CrewPrice(); if (!Has("pub") || Cash < P || Crew >= 10) return false; Cash -= P; Crew++; return true; }
		if (A.T == "tip") { const int64_t P = TipPrice(); Tip T; if (!Has("pub") || Cash < P || !FindTip(T)) return false; Cash -= P; Tips.push_back(T); Say("The bartender leans in", TipText(T), "good", "train"); return true; }
		if (A.T == "doctor") { const int64_t P = DoctorPrice(); if (!Has("doctor") || Health >= MaxHp() || Cash < P) return false; Cash -= P; Health = MaxHp(); return true; }
		return Classic ? false : Dailies(A);
	}

	/* Things that spend the day's energy. Last tells the screen how it went. */
	bool State::Dailies(const Action& A)
	{
		const int64_t N = A.N; const int I = A.I;
		if (A.T == "sbuy" || A.T == "ssell")
		{
			if (I < 0 || I >= (int)Stocks.size() || N < 1) return false;
			const int64_t P = StockPrice(I), Have = Port.Get(I);
			if (A.T == "sbuy")
			{
				if (N > MaxShares(I)) return false;
				const int64_t Pay = N * P + Fee(N * P); Cash -= Pay; PortCost.Set(I, (PortCost.Get(I) * Have + Pay) / (Have + N)); Port.Set(I, (int)(Have + N)); return true;
			}
			if (N > Have) return false;
			StockProfit += (int64_t)Round((P - PortCost.Get(I)) * N) - Fee(N * P); Cash += N * P - Fee(N * P);
			if (Have - N) Port.Set(I, (int)(Have - N)); else { Port.Drop(I); PortCost.Drop(I); } return true;
		}
		for (const char* T : {"tribute", "errand", "deal", "snitch", "part", "toss", "lab", "cook", "collect"}) if (A.T == T) return CrewsAndLab(A);
		if (A.T == "bag") { if (!Has("bags") || I < 0 || I >= (int)Bags.size() || In(BagsOwned, I) || Cash < Bags[I].Price) return false; Cash -= Bags[I].Price; BagsOwned.push_back(I); return true; }
		if (A.T == "home") { if (!Has("homes") || I <= HomeAt || I >= (int)Homes.size() || Cash < Homes[I].Price) return false; Energy += Homes[I].Energy - MaxEnergy(); Cash -= Homes[I].Price; HomeAt = I; return true; }
		if (A.T == "donate") { const int64_t D = Donation(); if (!Has("kitchen") || Cash < D || Gave == Day) return false; Cash -= D; Gave = Day; AddKarma(10); Last = {}; Last.N = D; return true; }
		if (Energy < 1) return false;
		if (A.T == "train")
		{
			if (I < 0 || I >= SkillCount || !Has(A.At) || TrainPrice(A.At, I) < 0 || Lv[I] >= MaxSkill || Cash < TrainPrice(A.At, I)) return false;
			Cash -= TrainPrice(A.At, I); Energy--; const bool bUp = Gain(I); Last = {}; Last.Up = bUp; return true;
		}
		if (A.T == "talk") { if (Talked == Day) return false; Talked = Day; Energy--; Meet(); return true; }
		if (A.T == "work")
		{
			if ((A.At != "office" && A.At != "burgers") || !Has(A.At)) return false;
			const int64_t Pay = A.At == "office" ? JobNow().Pay : 150 + 50 * Lv[Charm]; Energy--; Cash += Pay; AddHeat(-4); AddKarma(1); Last = {}; Last.N = Pay; return true;
		}
		if (A.T == "volunteer") { if (!Has("kitchen")) return false; Energy--; AddKarma(6); AddHeat(-3); Last = {}; return true; }
		if (A.T == "rob")
		{
			if (!Has("alley") || Health <= 15) return false;
			Energy--; AddKarma(-12); AddHeat(5); const bool bWin = F() < RobOdds(); int64_t W = 0;
			if (bWin) { const double S = (double)Scaled(0.03, 300), X = F(); W = (int64_t)Round(S * (0.5 + X) * (1 + std::max(0, -Karma) / 100.0)); Cash += W; } else Health -= 15;
			Last = {}; Last.Win = bWin; Last.N = W; return true;
		}
		if (A.T == "wrestle") { const int64_t S = WrestleStake(); if (!Has("pub") || Cash < S) return false; const bool bWin = F() < WrestleOdds(); Energy--; Cash += bWin ? S : -S; Last = {}; Last.Win = bWin; Last.N = S; return true; }
		if (A.T == "bet") // I is 0 red, 1 black, 2 green
		{
			if (!Has("casino") || N < 1 || N > std::min<int64_t>(Cash, BetMax) || I < 0 || I > 2) return false;
			const int Z = Int(0, 37), Hit = Z < 18 ? 0 : Z < 36 ? 1 : 2; const bool bWin = Hit == I; Energy--; const int64_t W = N * (Hit == 2 ? 17 : 1); Cash += bWin ? W : -N;
			Last = {}; Last.Hit = Hit; Last.Win = bWin; Last.N = bWin ? W : N; return true;
		}
		return false;
	}
	bool State::CrewsAndLab(const Action& A)
	{
		const int C = CrewAt(At), I = A.I; const int64_t N = A.N;
		if (A.T == "tribute") { const int64_t T = Tribute(); if (Cash < T || Gifted == Day) return false; Cash -= T; Gifted = Day; Respect(C, 8); return Done(Usd((double)T) + " well spent. Respect up 8."); }
		if (A.T == "errand")
		{
			if (I < 0 || I > 2 || Energy < 1 || ErrandDay == Day || Rep[C] <= -60) return false;
			Energy--; ErrandDay = Day;
			if (F() < ErrandOdds(I)) { const int64_t W = Scaled(0.015, 250); Cash += W; Respect(C, 12); for (int K = 0; K < 3; K++) if (K != C) Respect(K, -3); if (I == 1) AddKarma(-4); return Done("Clean work. They pay you " + Usd((double)W) + ". Respect up 12."); }
			Respect(C, -4);
			if (I == 0) { AddHeat(5); return Done("A patrol car follows you and you have to ditch it. Heat up, respect down 4."); }
			if (I == 1) { Health = std::max(1, Health - 12); return Done("He did not feel like paying. You lose 12 health and 4 respect."); }
			return Done("You carried a one. There was no one. Respect down 4.");
		}
		if (A.T == "deal")
		{
			const Deal D = DealNow(); const auto Was = Dealt.find(C);
			if (D.Good < 0 || (Was != Dealt.end() && Day < Was->second + DealWait) || N < 1 || N > std::min<int64_t>(std::min(D.N, Free()), Cash / D.Price)) return false;
			Cash -= D.Price * N; Add(D.Good, (int)N, D.Price); Fresh.insert(D.Good); Dealt[C] = Day; return Done(Num(N) + " " + Low(Goods[D.Good].Name) + ", no questions.");
		}
		if (A.T == "snitch")
		{
			if (I < 0 || I > 2 || Energy < 1 || Day >= Days || (Snitched && Day < Snitched + SnitchWait) || RaidedFor(I, Day + 1)) return false;
			Energy--; Snitched = Day; AddHeat(-8); const bool bHit = F() < SnitchOdds(), bSeen = F() < TraceOdds();
			if (bHit) Raids.push_back({I, Day + 1});
			Respect(I, bSeen ? -45 : 0); for (int K = 0; K < 3; K++) if (bHit && K != I) Respect(K, 4);
			return Done((bHit ? std::string("The raid on the ") + Crews[I].Name + " is tomorrow. Their goods will be scarce for four days." : std::string("The desk sergeant puts you on hold until you give up.")) + (bSeen ? " Somebody recognized your voice. Respect down 45." : " Nobody knows it was you."));
		}
		if (A.T == "part")
		{
			if (!Has("shop") || !In(ShopParts(At), I)) return false;
			const int64_t P = PartPrice(I); if (N < 1 || N > std::min<int64_t>(Free(), Cash / P)) return false;
			Cash -= P * N; Parts.Set(I, Parts.Get(I) + (int)N); std::string L = PartName(I); for (char& X : L) X = (char)tolower(X); return Done("Bought " + Num(N) + " " + L + ".");
		}
		if (A.T == "toss") { if (!Parts.Get(I)) return false; Parts.Drop(I); return true; }
		if (!Has("lab")) return false;
		if (A.T == "lab") { if (LabLv >= (int)Labs.size() || Cash < Labs[LabLv].Price) return false; Cash -= Labs[LabLv].Price; LabLv++; return Done("It smells of fresh paint. It is yours."); }
		if (A.T == "cook")
		{
			if (!LabLv || Batch.On || Energy < 1 || A.How < 0 || A.How > 2 || A.B < 0 || A.B >= LabLv || A.Mix.empty() || (int)A.Mix.size() > Labs[LabLv - 1].Slots) return false;
			for (int X : A.Mix) if (X < 0 || X > 7) return false;
			std::map<int, int> Needs; const int Packs = PacksFor(A.B, A.Mix, &Needs); if (Packs < 1) return false;
			const Method& H = Methods[A.How]; int64_t Paid = 0;
			for (const auto& X : Needs) { const int K = X.second * Packs; Paid += (int64_t)K * PartCost[X.first]; const int Left = Parts.Get(X.first) - K; if (Left) Parts.Set(X.first, Left); else Parts.Drop(X.first); }
			const double Made = H.Care + Lv[Smarts] * 0.1 + F(); struct Batch B; B.On = true; B.B = A.B; B.Mixers = A.Mix; B.N = Packs * PackSize; B.Q = Made < 0.7 ? 1 : Made < 1.5 ? 2 : 3; B.Cost = (int)Round((double)Paid / B.N); B.Ready = Day + H.Days; B.Bad = F() < FailOdds(A.How); Batch = B;
			Energy--; AddHeat(4); return Done(Num(B.N) + " on the way. Come back on day " + Num(B.Ready) + ".");
		}
		if (A.T == "collect")
		{
			if (!Batch.On || Day < Batch.Ready) return false;
			if (Batch.Bad) { Batch = {}; AddHeat(8); return Done("The batch went up in purple smoke. The ingredients are gone."); }
			const int K = std::min(Batch.N, Free()); if (!K) return false;
			const Mixed X = Mixing(Batch.B, Batch.Mixers); std::vector<int> Sorted = X.T; std::sort(Sorted.begin(), Sorted.end());
			std::string Key = Num(Batch.B) + ":"; for (size_t Y = 0; Y < Sorted.size(); Y++) Key += (Y ? "," : "") + Num(Sorted[Y]);
			std::vector<int> New; for (int Y : X.Met) if (!In(Known, Y)) New.push_back(Y);
			Known.insert(Known.end(), New.begin(), New.end());
			int Id = -1; for (int Y = 0; Y < (int)Mixes.size(); Y++) if (Mixes[Y].Key == Key) { Id = Y; break; }
			if (Id < 0)
			{
				int Top = X.T[0]; for (int Y : X.T) if (TraitValue[Y] > TraitValue[Top]) Top = Y;
				const std::string Stem = std::string(Traits[Top]) + " " + Bases[Batch.B].Name; int Same = 0; for (const Mix& Y : Mixes) Same += Y.Name.compare(0, Stem.size(), Stem) == 0;
				Mix Y; Y.Name = Stem + (Same ? " " + Num(Same + 1) : std::string()); Y.Key = Key; Y.B = Batch.B; Y.Mixers = Batch.Mixers; Y.T = X.T; Y.Q = Batch.Q; const double Mid = Bases[Batch.B].Unit * X.X; Y.Lo = (int)Round(Mid * 0.7); Y.Hi = (int)Round(Mid * 1.3); Id = (int)Mixes.size(); Mixes.push_back(Y);
			}
			const int G = MixFrom + Id, Had = Inv.Get(G) + Stash.Get(G), Q1 = Batch.Q; Mix& Y = Mixes[Id]; Y.Q = (Y.Q * Had + Q1 * K) / (Had + K);
			Add(G, K, Batch.Cost); Batch.N -= K; if (!Batch.N) Batch = {}; PriceMixes();
			std::string Told1; for (size_t Z = 0; Z < New.size(); Z++) { std::string L = Mixers[New[Z] / 100]; for (char& W : L) W = (char)tolower(W); Told1 += (Z ? ", and " : " You discovered ") + L + " turns " + Traits[New[Z] % 100] + " into " + Traits[React.at(New[Z])]; }
			std::string Gr = Grade(Q1); for (char& W : Gr) W = (char)tolower(W);
			return Done(Num(K) + " " + Gr + " " + Y.Name + "." + Told1 + (New.empty() ? "" : "."));
		}
		return false;
	}

	/* ---------- the walkable city ---------- */
	void State::Busted() { Inv = {}; Cost = {}; Parts = {}; Guns = {}; Cash -= Cash / 4; Heat = 0; Health = std::max(Health, MaxHp() / 2); }
	void State::Wasted() { Cash -= Cash / 10; Health = MaxHp(); AddHeat(-30); }

	/* ---------- saving: one walk over everything, used both ways ---------- */
	struct Writer
	{
		static constexpr bool Reading = false; std::ostringstream O; bool Ok = true;
		Writer() { O.precision(17); }
		template <class N> void Number(N& X) { O << X << ' '; }
		void Text(std::string& S) { O << S.size() << ' ' << S << ' '; }
	};
	struct Reader
	{
		static constexpr bool Reading = true; std::istringstream I; bool Ok = true;
		explicit Reader(const std::string& S) : I(S) {}
		template <class N> void Number(N& X) { if (!(I >> X)) { Ok = false; X = N(); } }
		void Text(std::string& S) { size_t N = 0; Number(N); I.get(); if (!Ok || N > 100000) { Ok = false; return; } S.resize(N); I.read(S.data(), (std::streamsize)N); if (!I) Ok = false; }
	};
	template <class A, class T> static void Io(A& S, T& X);
	template <class A, class T> static void Io(A& S, std::vector<T>& L) { size_t N = L.size(); S.Number(N); if (A::Reading) { if (!S.Ok || N > 100000) { S.Ok = false; return; } L.resize(N); } for (T& X : L) Io(S, X); }
	template <class A, class K, class V> static void Io(A& S, std::map<K, V>& M)
	{
		size_t N = M.size(); S.Number(N); if (!S.Ok || N > 100000) { S.Ok = false; return; }
		if (A::Reading) { M.clear(); for (size_t I = 0; I < N && S.Ok; I++) { K Key{}; V Val{}; Io(S, Key); Io(S, Val); M[Key] = Val; } }
		else for (auto& X : M) { K Key = X.first; Io(S, Key); Io(S, X.second); }
	}
	template <class A, class K, class V> static void Io(A& S, std::pair<K, V>& X) { Io(S, X.first); Io(S, X.second); }
	template <class A, class T, bool B> static void Io(A& S, Dict<T, B>& D) { Io(S, D.L); }
	template <class A> static void Io(A& S, std::string& X) { S.Text(X); }
	template <class A> static void Io(A& S, News& X) { Io(S, X.Good); Io(S, X.Dir); Io(S, X.Text); }
	template <class A> static void Io(A& S, Tip& X) { Io(S, X.Day); Io(S, X.At); Io(S, X.Good); Io(S, X.Dir); }
	template <class A> static void Io(A& S, Raid& X) { Io(S, X.Crew); Io(S, X.Day); }
	template <class A> static void Io(A& S, Visit& X) { Io(S, X.Day); Io(S, X.P); }
	template <class A> static void Io(A& S, Mix& X) { Io(S, X.Name); Io(S, X.Key); Io(S, X.B); Io(S, X.Mixers); Io(S, X.T); Io(S, X.Q); Io(S, X.Lo); Io(S, X.Hi); }
	template <class A> static void Io(A& S, Batch& X) { Io(S, X.On); Io(S, X.B); Io(S, X.Mixers); Io(S, X.N); Io(S, X.Q); Io(S, X.Cost); Io(S, X.Ready); Io(S, X.Bad); }
	template <class A> static void Io(A& S, Event& X) { int K = (int)X.Kind; Io(S, K); X.Kind = (Event::Type)K; Io(S, X.Id); Io(S, X.Title); Io(S, X.Text); Io(S, X.Yes); Io(S, X.No); Io(S, X.Tone); Io(S, X.Art); Io(S, X.Said); Io(S, X.N); Io(S, X.I); Io(S, X.Story); Io(S, X.Node); Io(S, X.Sum); }
	template <class A> static void Io(A& S, Fight& X) { Io(S, X.On); Io(S, X.Lvl); Io(S, X.Deputies); Io(S, X.Start); Io(S, X.Hp); Io(S, X.Log); Io(S, X.Done); }
	template <class A> static void Io(A& S, Ending& X) { Io(S, X.On); Io(S, X.Dead); Io(S, X.How); Io(S, X.Net); }
	template <class A, class T> static void Io(A& S, T& X) { static_assert(std::is_arithmetic_v<T>); S.Number(X); }
	template <class A> static void Walk(A& S, State& X)
	{
		Io(S, X.Classic); Io(S, X.Seed); Io(S, X.R); Io(S, X.Daily); Io(S, X.Day); Io(S, X.Days); Io(S, X.At); Io(S, X.Coat); Io(S, X.Crew); Io(S, X.Health); Io(S, X.CopRank); Io(S, X.Cash); Io(S, X.Bank); Io(S, X.Debt); Io(S, X.Heat); Io(S, X.Warned); Io(S, X.Borrowed);
		Io(S, X.Inv); Io(S, X.Stash); Io(S, X.Cost); Io(S, X.StashCost); Io(S, X.Guns); Io(S, X.Parts); Io(S, X.Port); Io(S, X.PortCost); Io(S, X.Prices); Io(S, X.Items); Io(S, X.Seen); Io(S, X.Hist); Io(S, X.Tips); Io(S, X.Q); Io(S, X.Fight); Io(S, X.Over);
		Io(S, X.Profit); Io(S, X.Best); Io(S, X.StockProfit); Io(S, X.BestText); Io(S, X.Trades); Io(S, X.Wins); for (int I = 0; I < SkillCount; I++) { Io(S, X.Lv[I]); Io(S, X.Xp[I]); }
		Io(S, X.Who); Io(S, X.HomeAt); Io(S, X.Energy); Io(S, X.Karma); Io(S, X.BagsOwned); Io(S, X.Rep); Io(S, X.Known); Io(S, X.Told); Io(S, X.Raids); Io(S, X.Dealt); Io(S, X.Sales);
		std::vector<int> Fr(X.Fresh.begin(), X.Fresh.end()); Io(S, Fr); X.Fresh = std::set<int>(Fr.begin(), Fr.end());
		Io(S, X.Mixes); Io(S, X.LabLv); Io(S, X.Batch); Io(S, X.Flags); Io(S, X.Snitched); Io(S, X.ErrandDay); Io(S, X.Gifted); Io(S, X.Gave); Io(S, X.Talked); Io(S, X.Undercut);
	}
	std::string State::Save() const { Writer W; State Copy = *this; W.O << "ct2 "; Walk(W, Copy); return W.O.str(); }
	bool State::Load(const std::string& Text)
	{
		if (Text.compare(0, 4, "ct2 ") != 0) return false;
		Reader R1(Text.substr(4)); State S; Walk(R1, S);
		if (!R1.Ok || S.At < 0 || S.At >= S.Stops() || S.Day < 1 || S.Rep.size() != 3 || S.HomeAt < 0 || S.HomeAt > 3 || S.LabLv < 0 || S.LabLv > 3 || S.CopRank < 0 || S.Fight.Lvl < 0 || S.Fight.Lvl > 2) return false;
		for (const Event& E : S.Q) if (E.Kind == Event::Talk && (E.Story < 0 || E.Story >= (int)Stories().size() || E.Node < 0 || E.Node >= (int)Stories()[E.Story].Nodes.size())) return false;
		const int Top = MixFrom + (int)S.Mixes.size(); for (const auto* D : {&S.Inv, &S.Stash}) for (const auto& X : D->L) if (X.first < 0 || X.first >= Top) return false;
		*this = S; return true;
	}
}
