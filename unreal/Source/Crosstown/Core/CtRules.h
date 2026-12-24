// The whole original game: trading, skills, karma, crews, stocks, the lab, conversations, police and all three rule sets.
// Plain C++ with no Unreal types, so Tests/ can play it side by side with the web version, move for move.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <map>
#include <set>
#include <string>
#include <vector>

namespace Ct
{
	/** Counts by number. Keeps the order things were added in, or number order when Sorted, as the original did. */
	template <class T, bool Sorted = false> struct Dict
	{
		std::vector<std::pair<int, T>> L;
		T Get(int K) const { for (const auto& X : L) if (X.first == K) return X.second; return T(); }
		bool Has(int K) const { for (const auto& X : L) if (X.first == K) return true; return false; }
		void Set(int K, T V)
		{
			for (auto& X : L) if (X.first == K) { X.second = V; return; }
			auto At = L.end(); if (Sorted) At = std::find_if(L.begin(), L.end(), [K](const auto& X) { return X.first > K; });
			L.insert(At, {K, V});
		}
		void Drop(int K) { L.erase(std::remove_if(L.begin(), L.end(), [K](const auto& X) { return X.first == K; }), L.end()); }
		int Sum() const { int S = 0; for (const auto& X : L) S += (int)X.second; return S; }
		bool Empty() const { return L.empty(); }
	};

	enum Special { None = 0, Up = 1, Down = 2 };
	enum SkillId { Str, Tough, Agi, Smarts, Charm, SkillCount };
	enum FightMove { Run, Shoot, Drop, Leave };
	struct Good { const char* Name; int Lo, Hi; Special Kind; const char* DownText; };
	struct Place { const char* Name; int Cops, Min, Max; std::vector<std::string> Services; };
	struct Gun { const char* Name; int Price, Dmg; };
	struct Skill { const char* Name; };
	struct Start { const char* Name; const char* Text; int Lv[SkillCount]; };
	struct Job { const char* Name; int Need, Pay; };
	struct Home { const char* Name; int Price, Energy, Heal; };
	struct Bag { const char* Name; int N, Price; double Slow; const char* Text; };
	struct Cop { const char* Name; const char* Dep; const char* Deps; int Armor, DArmor, Atk, Def, Min, Max, Dmg; };
	struct Stock { const char* Name; int P; double Drift, Trend, Vol; const char* Risk; const char* UpText; const char* DownText; };
	struct Crew { const char* Name; uint32_t Color; std::vector<int> Turf; };
	struct Errand { SkillId Skill; const char* Name; };
	struct Lab { const char* Name; int Price, Packs, Slots; };
	struct Method { const char* Name; int Days; double Fail, Care; };
	struct Base { const char* Name; int Unit, Trait; };
	struct Person { const char* Name; uint32_t Color; };
	struct Choice { const char* Text = ""; int Go = -1; double Pay = 0; int NeedSkill = -1, Need = 0; bool Roll = false; int Skill = -1; double Base = 0, Per = 0; int Ok = 0, No = 0; }; // NeedSkill 5 is karma
	struct StoryNode { const char* Text = ""; double Cash = 0; int Karma = 0, Hp = 0; double Heat = 0; int Coat = 0, Crew = 0, Xp = -1, Tip = 0, Goods = 0; double Lose = 0, Debt = 0; const char* Flag = ""; std::vector<Choice> Choices; };
	struct Story { const char* Id = ""; int Who = 0; std::vector<int> At; bool Debt = false; const char* After = ""; int Wait = 0; double Pct = 0.03; int Min = 300; std::vector<StoryNode> Nodes; };

	extern const std::vector<Good> Goods;      // 0 to 11. Homemade mixes are numbered from 12
	extern const std::vector<Place> Places;
	extern const std::vector<Gun> Guns;
	extern const std::vector<Skill> Skills;
	extern const std::vector<Start> Starts;
	extern const std::vector<Job> Jobs;
	extern const std::vector<Home> Homes;
	extern const std::vector<Bag> Bags;
	extern const std::vector<Cop> Cops;
	extern const std::vector<Stock> Stocks;
	extern const std::vector<Crew> Crews;
	extern const std::vector<Errand> Errands;
	extern const std::vector<Lab> Labs;
	extern const std::vector<Method> Methods;
	extern const std::vector<Base> Bases;
	extern const std::vector<Person> People;
	extern const char* const Mixers[8];
	extern const char* const Traits[14];
	const std::vector<Story>& Stories();
	constexpr int Downtown = 3, MixFrom = 12, GunSpace = 4, MaxSkill = 10, BetMax = 50000, SnitchWait = 5, DealWait = 3, PackSize = 10;

	uint32_t Hash(std::initializer_list<int64_t> N);
	struct Random
	{
		uint32_t R = 0;
		double Next();
		int Int(int A, int B) { return A + (int)std::floor(Next() * (B - A + 1)); } // inclusive
	};
	std::string Usd(double N);
	std::string Low(const std::string& Name);

	struct News { int Good = 0, Dir = 0; std::string Text; };
	struct Market { std::map<int, int> P; std::vector<News> Items; int Die = 0; };
	struct Tip { int Day = 0, At = 0, Good = 0, Dir = 0; };
	struct Raid { int Crew = 0, Day = 0; };
	struct Visit { int Day = 0; std::map<int, int> P; };
	struct Mix { std::string Name, Key; int B = 0; std::vector<int> Mixers, T; double Q = 0; int Lo = 0, Hi = 0; };
	struct Batch { bool On = false; int B = 0; std::vector<int> Mixers; int N = 0, Q = 0, Cost = 0, Ready = 0; bool Bad = false; };
	struct Deal { int Good = -1, Price = 0, N = 0; };
	struct Mixed { std::vector<int> T, Met; bool Unsure = false; double X = 1; }; // a reaction is mixer * 100 + trait
	/** Something the player has to answer before going on. */
	struct Event
	{
		enum Type { Message, Ask, Pick, Talk } Kind = Message;
		std::string Id, Title, Text, Yes, No, Tone, Art, Said;
		int64_t N = 0; int I = 0; // price or stake; pockets, gun or crew
		int Story = 0, Node = 0;
		std::vector<std::string> Sum;
	};
	struct Fight { bool On = false; int Lvl = 0, Deputies = 0, Start = 0; double Hp = 100; std::vector<std::string> Log; std::string Done; };
	struct Ending { bool On = false, Dead = false; std::string How; int64_t Net = 0; };
	/** How the last daily action went. */
	struct Result { std::string Note; bool Up = false, Win = false; int64_t N = 0; int Hit = 0; };
	/** T is what to do; the rest depends on it. See State::Act. */
	struct Action { std::string T; int G = 0; int I = 0; int64_t N = 0; bool Yes = false; std::string At; int How = 0; int B = 0; std::vector<int> Mix; };

	struct State
	{
		bool Classic = false;
		uint32_t Seed = 1, R = 0;
		int64_t Daily = 0;
		int Day = 1, Days = 30, At = 0, Coat = 100, Crew = 0, Health = 100, CopRank = 0;
		int64_t Cash = 2000, Bank = 0, Debt = 5500;
		double Heat = 0;
		bool Warned = false, Borrowed = false;
		Dict<int> Inv, Stash; Dict<double> Cost, StashCost;
		Dict<int, true> Guns, Parts, Port; Dict<double, true> PortCost;
		std::map<int, int> Prices; std::vector<News> Items;
		std::map<int, Visit> Seen; std::vector<int64_t> Hist; std::vector<Tip> Tips; std::vector<Event> Q;
		struct Fight Fight; Ending Over; Result Last;
		int64_t Profit = 0, Best = 0, StockProfit = 0; std::string BestText; int Trades = 0, Wins = 0;
		// characters: not in Classic
		int Lv[SkillCount] = {}, Xp[SkillCount] = {};
		std::string Who; int HomeAt = 0, Energy = 3, Karma = 0;
		std::vector<int> BagsOwned, Rep = {0, 0, 0}, Known, Told; std::vector<Raid> Raids;
		std::map<int, int> Dealt, Sales; std::set<int> Fresh; std::vector<Mix> Mixes; int LabLv = 0; struct Batch Batch;
		std::map<std::string, int> Flags;
		int Snitched = 0, ErrandDay = 0, Gifted = 0, Gave = 0, Talked = 0, Undercut = 0;

		/** Starts a run. Learned is the list of lab reactions discovered in earlier runs. */
		void Begin(uint32_t InSeed, bool bClassic = false, int InDays = 30, const std::vector<int>& Learned = {}, bool bPick = true, int From = 0);
		/** The one way to change anything. Returns false, and changes nothing, if it is not allowed. */
		bool Act(const Action& A);

		// ---- questions
		std::vector<int> AllGoods() const;
		std::string Name(int G) const;
		int Lo(int G) const, Hi(int G) const;
		int Price(int G) const { auto I = Prices.find(G); return I == Prices.end() ? 0 : I->second; }
		int Stops() const { return Classic ? 6 : 8; }
		bool Has(const std::string& Service) const;
		int Carried() const { return Inv.Sum(); }
		int GunCount() const { return Guns.Sum(); }
		int BagRoom() const;
		int Capacity() const { return Coat + Crew * 10 + Lv[Str] * 3 + BagRoom(); }
		int Used() const { return Carried() + (Classic ? 0 : GunCount() * GunSpace) + Parts.Sum(); }
		int Free() const { return std::max(0, Capacity() - Used()); }
		int MaxHp() const { return 100 + Lv[Tough] * 10; }
		int MaxEnergy() const { return Homes[HomeAt].Energy; }
		int64_t StockValue() const;
		int64_t Net() const { return Cash + Bank - Debt + StockValue(); }
		int64_t Worth() const;
		double DebtRate() const { return 0.1 - Lv[Smarts] * 0.004; }
		double RunOdds() const;
		int64_t SellPrice(int G) const;
		int MaxBuy(int G) const;
		int MaxSell(int G) const;
		int MaxBorrow() const;
		int64_t TrainPrice(const std::string& Where, int K) const;
		static int Need(int L) { return L / 2 + 1; }
		const Job& JobNow() const;
		int64_t Scaled(double Pct, int Min) const;
		int64_t WrestleStake() const { return std::max<int64_t>(200, std::min<int64_t>(BetMax, (int64_t)std::floor(std::max<int64_t>(0, Net()) * 0.02 / 100 + 0.5) * 100)); }
		double WrestleOdds() const { return 0.3 + Lv[Str] * 0.06; }
		double RobOdds() const { return 0.4 + Lv[Str] * 0.05; }
		int64_t Donation() const { return Scaled(0.02, 500); }
		int64_t Tribute() const { return Scaled(0.03, 500); }
		int GunPrice(int I) const;
		int64_t TipPrice() const;
		int64_t CrewPrice() const;
		int64_t DoctorPrice() const;
		std::string KarmaName() const;
		static std::string Rank(int64_t N);
		static int Score(int64_t N) { return N <= 0 ? 0 : (int)std::min(100.0, std::floor(std::sqrt(N / 31.5) + 0.5)); }
		std::string TipText(const Tip& T) const;
		Market MarketFor(int OnDay, int Where) const;
		// crews
		static int CrewAt(int Where);
		static std::string RepName(int N) { return N >= 60 ? "Family" : N >= 25 ? "Friend" : N > -25 ? "Stranger" : N > -60 ? "Unwelcome" : "Marked"; }
		int RaidedFor(int C, int OnDay) const;
		double ErrandOdds(int I) const { return 0.5 + 0.045 * Lv[Errands[I].Skill]; }
		double SnitchOdds() const { return 0.55 + 0.03 * Lv[Smarts]; }
		double TraceOdds() const { return 0.35 - 0.02 * Lv[Agi]; }
		Deal DealNow() const;
		// stocks
		struct Quote { int P = 0, News = 0; };
		Quote QuoteOn(int I, int OnDay) const;
		int StockPrice(int I) const { return QuoteOn(I, Day).P; }
		double StockMove(int I) const { return (double)StockPrice(I) / QuoteOn(I, Day - 1).P - 1; }
		static int64_t Fee(int64_t V) { return (int64_t)std::ceil(V * 0.01); }
		int64_t MaxShares(int I) const;
		std::vector<News> StockNews() const; // Good is the company, or -1 for the whole market
		double ReadOdds() const { return 0.5 + Lv[Smarts] * 0.015; }
		int Read(int I) const;
		// the lab. Parts 0 to 2 are bases, 3 to 10 are mixers
		static std::string PartName(int I) { return I < 3 ? Bases[I].Name : Mixers[I - 3]; }
		static std::vector<int> ShopParts(int Where);
		int PartPrice(int I) const;
		static Mixed Mixing(int B, const std::vector<int>& M, const std::vector<int>* Knows = nullptr);
		int LovedAt(int Where) const;
		double FailOdds(int How) const { return std::max(0.02, Methods[How].Fail - 0.01 * Lv[Smarts]); }
		static std::string Grade(double X) { return X < 1.5 ? "Rough" : X < 2.5 ? "Solid" : "Premium"; }
		int PacksFor(int B, const std::vector<int>& M, std::map<int, int>* Needs = nullptr) const;
		int Demand() const;
		std::string Refusal(int G) const;
		// conversations
		const StoryNode& NodeOf(const Event& E) const { return Stories()[E.Story].Nodes[E.Node]; }
		double Odds(const Choice& C) const { return std::min(0.95, C.Base + (C.Skill >= 0 ? C.Per * Lv[C.Skill] : 0)); }
		bool CanChoose(const Choice& C, int64_t N) const;

		// ---- things that only happen in the walkable city
		void Busted();  // the police take what you carry
		void Wasted();  // the hospital takes a cut
		void AddHeat(double N);
		void Judge(int N) { AddKarma(N); }

		std::string Save() const;
		bool Load(const std::string& Text);
	private:
		double F() { Random X{R}; const double V = X.Next(); R = X.R; return V; }
		int Int(int A, int B) { return A + (int)std::floor(F() * (B - A + 1)); }
		void Say(const std::string& Title, const std::string& Text, const char* Tone = "plain", const char* Art = "");
		void AskFor(const char* Id, const std::string& Title, const std::string& Text, const std::string& Yes, const std::string& No, int64_t N, int I, const char* Art);
		void Add(int G, int N, double Price);
		void Take(int G, int N);
		void AddKarma(int N) { if (!Classic) Karma = std::max(-100, std::min(100, Karma + N)); }
		void Respect(int C, int N) { Rep[C] = std::max(-100, std::min(100, Rep[C] + N)); }
		int RandomHeld(int Min = 1);
		void Die(const std::string& How, bool bFinal = false);
		void Arrive(Market* Out = nullptr);
		void PriceMixes();
		void DoTravel(int To);
		void ClassicEvent(int Die);
		void ModernEvent(bool bLayLow);
		void Moral();
		void Risk();
		void Answer(const Event& E, bool bYes);
		void Meet();
		bool Gain(int K);
		bool TalkTo(int I);
		bool FindTip(Tip& Out);
		void StartFight(int Lvl, int Deputies);
		void CopsFire();
		void DoFight(int Move);
		bool Done(const std::string& Note) { Last = Result(); Last.Note = Note; return true; }
		bool Dailies(const Action& A);
		bool CrewsAndLab(const Action& A);
	};
}
