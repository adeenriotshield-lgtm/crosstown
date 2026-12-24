// The street grid: lanes, turns and lights. Plain C++. Unreal axes: X east, Y south, centimetres. Traffic keeps right.
#pragma once
#include <cmath>
#include <cstdlib>

namespace Ct
{
	struct Vec { double X = 0, Y = 0; };
	inline Vec operator+(Vec A, Vec B) { return {A.X + B.X, A.Y + B.Y}; }
	inline Vec operator-(Vec A, Vec B) { return {A.X - B.X, A.Y - B.Y}; }
	inline Vec operator*(Vec A, double S) { return {A.X * S, A.Y * S}; }
	inline double Dot(Vec A, Vec B) { return A.X * B.X + A.Y * B.Y; }
	inline double Len(Vec A) { return std::sqrt(Dot(A, A)); }

	struct Grid
	{
		int NX = 7, NY = 7; double BlockX = 8400, BlockY = 6400, Road = 1800;
		int CrossX() const { return NX - 1; } // junctions along each axis; the outermost ones are the edge of the playable city
		int CrossY() const { return NY - 1; }
		static Vec Dir(int D) { static const Vec V[4] = {{1, 0}, {0, 1}, {-1, 0}, {0, -1}}; return V[D & 3]; }
		static Vec Right(int D) { return Dir(D + 1); }
		static int StepX(int D) { return (int)Dir(D).X; }
		static int StepY(int D) { return (int)Dir(D).Y; }
		Vec Block(int I, int J) const { return {(I - (NX - 1) / 2.0) * (BlockX + Road), (J - (NY - 1) / 2.0) * (BlockY + Road)}; }
		Vec Cross(int I, int J) const { return Block(I, J) + Vec{(BlockX + Road) / 2, (BlockY + Road) / 2}; }
		bool Inside(int I, int J) const { return I >= 0 && J >= 0 && I < CrossX() && J < CrossY(); }
		// Lane 0 is beside the centre line, lane 1 beside the parked cars.
		static double LaneOffset(int Lane) { return Lane ? 505 : 170; }
		Vec StopPoint(int I, int J, int D, int Lane) const { return Cross(I, J) - Dir(D) * (Road / 2 + 420) + Right(D) * LaneOffset(Lane); }
		Vec ExitPoint(int I, int J, int D, int Lane) const { return Cross(I, J) + Dir(D) * (Road / 2 + 350) + Right(D) * LaneOffset(Lane); }
		/** Next heading at a junction. Never a U-turn, never out of the city. Toward, when given, picks the way that gets closest to it. */
		int Turn(int I, int J, int D, int Lane, double Roll, const Vec* Toward = nullptr) const
		{
			int Best = -1; double Score = 1e18; int Ok[3], N = 0;
			for (int T : {0, 1, 3})
			{
				const int E = (D + T) & 3, X = I + StepX(E), Y = J + StepY(E);
				if (!Inside(X, Y)) continue;
				if (Toward) { const double S = Len(*Toward - Cross(X, Y)); if (S < Score) { Score = S; Best = E; } }
				else if (T == 0 || (T == 1) == (Lane == 1)) Ok[N++] = E; // right turns from the outside lane, left from the inside
				if (Best < 0) Best = E;
			}
			return Toward || !N ? (Best < 0 ? (D + 2) & 3 : Best) : Ok[(int)(Roll * N) % N];
		}
	};
	/** 0 green, 1 amber, 2 red, for traffic heading D. */
	inline int Signal(double Time, int D)
	{
		const double T = std::fmod(Time + (D & 1 ? 17.0 : 0.0), 34.0);
		return T < 13 ? 0 : T < 15.5 ? 1 : 2;
	}
}
