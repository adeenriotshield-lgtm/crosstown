// Crosstown's trading rules. Plain C++ with no Unreal types, so Tests/ can check it against the original game.
#pragma once
#include <cstdint>
#include <cmath>
#include <map>
#include <string>
#include <vector>
#include <sstream>
#include <algorithm>

namespace Ct
{
	enum Special { None = 0, Up = 1, Down = 2 };
	struct Good { const char* Id; const char* Name; int Lo, Hi; Special Kind; const char* DownText; };
	struct Place { const char* Name; int Min, Max; bool Bank, Shark, Doctor; };
	struct News { int Good; int Dir; std::string Text; };
	struct Market { std::vector<int> Price; std::vector<News> Items; }; // price 0 means not sold here today

	extern const std::vector<Good> Goods;
	extern const std::vector<Place> Places;
	constexpr int Downtown = 3;

	uint32_t Hash(std::initializer_list<int64_t> N);
	struct Random
	{
		uint32_t R = 0;
		double Next();
		int Int(int A, int B) { return A + (int)std::floor(Next() * (B - A + 1)); } // inclusive
	};
	Market MarketFor(uint32_t Seed, int Day, int At);

	struct State
	{
		uint32_t Seed = 1;
		int Day = 1, Days = 30, At = Downtown, Coat = 100, Health = 100;
		int64_t Cash = 2000, Bank = 0, Debt = 5500, Profit = 0;
		double Heat = 0;
		bool Borrowed = false, HasGun = false;
		std::vector<int> Held;
		std::vector<double> Cost; // average price paid
		Market Now;

		void Begin(uint32_t InSeed);
		int Used() const;
		int Free() const { return std::max(0, Coat - Used() - (HasGun ? 4 : 0)); }
		int64_t Net() const { return Cash + Bank - Debt; }
		int MaxBuy(int G) const;
		int MaxBorrow() const { return Borrowed ? 0 : (int)std::max<int64_t>(0, std::min<int64_t>(5000, 25000 - Debt)); }
		bool Buy(int G, int N);
		bool Sell(int G, int N);
		bool Travel(int To);
		bool Deposit(int64_t N);
		bool Withdraw(int64_t N);
		bool Repay(int64_t N);
		bool Borrow(int64_t N);
		void Busted();  // the police take what you carry
		void Wasted();  // the hospital takes a cut
		std::string Save() const;
		bool Load(const std::string& Text);
	};
}
