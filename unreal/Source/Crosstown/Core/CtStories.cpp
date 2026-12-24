// Made by ArtTools/stories.js from src/stories.js. Do not edit by hand.
#include "CtRules.h"

namespace Ct
{
	const std::vector<Person> People = {
		{"Dolores", 0x8a3ab9},
		{"Officer Alvarez", 0x2f5597},
		{"Viktor", 0x2f8f4e},
		{"Reggie", 0xe8a317},
		{"Marcus", 0xd62828},
		{"Priya", 0x0f8b8d},
		{"A man in a grey suit", 0x6b7480},
		{"Benny", 0x7d4e2d},
		{"Toni", 0x1f5fbf},
		{"Madame Zelda", 0xd6457a},
		{"Walt", 0x5c677d},
		{"Sal", 0x141113},
		{"Captain Oyelaran", 0x1f3f73},
		{"Kevin", 0x5b8f3a},
		{"The pigeon man", 0x6d5a46},
		{"Gunnar and Liv", 0xe8590c},
		{"Dr. Chen", 0xdfe7f0},
		{"The bride", 0xf6f1ee},
	};
	static Story dolores_()
	{
		Story S; S.Id = "dolores"; S.Who = 0; S.At = {};
		S.Nodes.resize(5);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"You. Tall one. These bags are heavier than my last husband and twice as much use.\"";
			{ Choice C; C.Text = "Carry her bags"; C.Go = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Pretend to be asleep"; C.Go = 1; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "\"I can see your eyes moving, sweetheart.\" She tells the whole car about you until your stop."; N.Karma = -4; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "Six flights. At the top she looks at your coat, then at you. \"I ran numbers for eleven years. That is a working coat. What do you sell?\""; N.Karma = 4;
			{ Choice C; C.Text = "\"Honestly? Everything.\""; C.Go = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Vacuum cleaners.\""; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[3]; N.Text = "\"Good. I hate liars.\" She makes one phone call and writes something on the back of a church bulletin."; N.Karma = 2; N.Tip = 1; N.Flag = "dolores"; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "\"In that coat.\" She gives you a sandwich and a long look. The sandwich is excellent."; N.Hp = 10; }
		return S;
	}
	static Story dolores2_()
	{
		Story S; S.Id = "dolores2"; S.Who = 0; S.At = {}; S.Debt = true; S.After = "dolores"; S.Wait = 3;
		S.Nodes.resize(5);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"There you are! Rosa has a cold and we need a fourth for cards. Sit. It is for money, we are not animals.\"";
			{ Choice C; C.Text = "Play to win"; C.Roll = true; C.Skill = 3; C.Base = 0.4; C.Per = 0.06; C.Ok = 1; C.No = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Let her win"; C.Go = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"I can't stay.\""; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "You take the pot. Silence. Then Dolores laughs until she has to sit down. \"Finally, somebody who can count.\""; N.Cash = 1; N.Xp = 3; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "You are taken apart by three women with a combined age of 240. They thank you for coming."; N.Cash = -0.5; N.Xp = 3; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "\"You let me win. Nobody has let me win since 1971.\" She pats your cheek. \"That shark you owe? I changed his diapers. I will have a word.\""; N.Karma = 5; N.Debt = -0.2; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "\"Nobody ever can,\" she says, and deals three hands."; }
		return S;
	}
	static Story rookie_()
	{
		Story S; S.Id = "rookie"; S.Who = 1; S.At = {};
		S.Nodes.resize(5);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"Excuse me. Hi. Could you, uh, tell me what is in the coat?\" It is his first week. The badge is on upside down.";
			{ Choice C; C.Text = "\"Your badge is upside down.\""; C.Roll = true; C.Skill = 4; C.Base = 0.5; C.Per = 0.05; C.Ok = 1; C.No = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Run"; C.Roll = true; C.Skill = 2; C.Base = 0.5; C.Per = 0.05; C.Ok = 2; C.No = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Tell him the truth"; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "He looks down. By the time he has fixed it and looked up, you are a rumor."; N.Xp = 4; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "He chases you for one block, gets a stitch, and waves you on like a relay runner."; N.Heat = 8; N.Xp = 2; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "\"I am really sorry about this,\" he says, and means it, and takes a third of what you are carrying."; N.Lose = 0.34; N.Heat = 6; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "You tell him. All of it. He is quiet for a while. \"Nobody has ever just answered.\" He walks away, thinking hard."; N.Karma = 5; N.Flag = "rookie"; }
		return S;
	}
	static Story rookie2_()
	{
		Story S; S.Id = "rookie2"; S.Who = 1; S.At = {}; S.After = "rookie"; S.Wait = 3;
		S.Nodes.resize(4);
		{ StoryNode& N = S.Nodes[0]; N.Text = "Same cop, badge the right way up. \"I should not be here. They have a list. You are on it.\" He holds a coffee in each hand.";
			{ Choice C; C.Text = "Take the coffee and talk"; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Give him another name"; C.Go = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Offer him $n"; C.Go = 3; C.Pay = 1; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "He wants to quit and open a bakery. You tell him to do it. He tears a page out of his notebook and eats it."; N.Heat = -35; N.Karma = 4; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "He writes it down slowly. \"And he did what?\" You had not thought that far. Neither of you enjoys the rest."; N.Heat = -60; N.Karma = -15; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "He looks at the money as if it were a dead bird. Then he takes it. Something in his face closes."; N.Heat = -45; N.Karma = -8; }
		return S;
	}
	static Story chess_()
	{
		Story S; S.Id = "chess"; S.Who = 2; S.At = {2}; S.Pct = 0.03; S.Min = 200;
		S.Nodes.resize(8);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"Sit. Five minutes. $n. I am an old man, what are you afraid of?\" The pieces are already set up. His side looks well rested.";
			{ Choice C; C.Text = "Play for $n"; C.Go = 1; C.Pay = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Teach me instead.\""; C.Go = 6; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Keep walking"; C.Go = 7; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "Ten moves in, your bishop is not where you left it. He is looking very hard at a tree.";
			{ Choice C; C.Text = "Beat him anyway"; C.Roll = true; C.Skill = 3; C.Base = 0.3; C.Per = 0.07; C.Ok = 2; C.No = 5; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"The bishop, Viktor.\""; C.Roll = true; C.Skill = 4; C.Base = 0.45; C.Per = 0.05; C.Ok = 3; C.No = 5; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Move two of his while he looks at the tree"; C.Roll = true; C.Skill = 2; C.Base = 0.35; C.Per = 0.06; C.Ok = 4; C.No = 5; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[2]; N.Text = "\"Again,\" he says, already paying. \"Again!\" You leave while you are ahead."; N.Cash = 2; N.Xp = 3; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "A long silence. \"Forty years,\" he says, \"and you are the third to notice.\" He pays double and shakes your hand."; N.Cash = 3; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "He studies the board for a full minute. \"I do not remember being this bad,\" he says, and pays."; N.Cash = 2; N.Karma = -3; }
		{ StoryNode& N = S.Nodes[5]; N.Text = "Mate in four. He explains each move, which is worse."; N.Xp = 3; }
		{ StoryNode& N = S.Nodes[6]; N.Text = "He is so surprised that he does. An hour goes by. You understand knights now, and possibly your father."; N.Xp = 3; N.Karma = 2; }
		{ StoryNode& N = S.Nodes[7]; N.Text = "\"Everyone is so busy,\" he tells the pigeons."; }
		return S;
	}
	static Story sax_()
	{
		Story S; S.Id = "sax"; S.Who = 3; S.At = {}; S.Pct = 0.04; S.Min = 250;
		S.Nodes.resize(5);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"I will be straight with you. My horn is in the pawn shop. $n gets it out. I have an audition Friday and, right now, a kazoo.\"";
			{ Choice C; C.Text = "Give him $n"; C.Go = 2; C.Pay = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Play me something on the kazoo.\""; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Buy the pawn ticket off him cheap"; C.Go = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Wish him luck"; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "He plays \"Round Midnight\" on a kazoo. A man across the platform starts crying. You are not completely fine either.";
			{ Choice C; C.Text = "Give him $n"; C.Go = 2; C.Pay = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Clap, and go"; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[2]; N.Text = "He holds the money with both hands. \"I will find you,\" he says, and for once it is not a threat."; N.Karma = 12; N.Flag = "sax"; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "He is broke enough to take it. You sell the horn across town before lunch. It had his name inside the case."; N.Cash = 1.5; N.Karma = -15; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "\"Luck,\" he says, trying it out. \"Sure.\""; }
		return S;
	}
	static Story sax2_()
	{
		Story S; S.Id = "sax2"; S.Who = 3; S.At = {}; S.After = "sax"; S.Wait = 4; S.Pct = 0.04; S.Min = 250;
		S.Nodes.resize(4);
		{ StoryNode& N = S.Nodes[0]; N.Text = "New hat, same grin. \"I got it! House band, five nights a week. I told you I would find you.\" He has an envelope with $n in it, several times over.";
			{ Choice C; C.Text = "Take what he owes"; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Keep it. Play something.\""; C.Go = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Know anyone who needs work?\""; C.Go = 3; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "\"With interest,\" he says, and counts it twice so you can see it is all there."; N.Cash = 4; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "He plays for ten minutes on a Metro platform. Three trains come and nobody gets on."; N.Karma = 15; N.Hp = 25; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "\"My cousin. Very quiet, very large.\" The cousin nods. You have a runner."; N.Crew = 1; }
		return S;
	}
	static Story corner_()
	{
		Story S; S.Id = "corner"; S.Who = 4; S.At = {};
		S.Nodes.resize(7);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"You know whose corner this is?\" He has two friends. The friends have friends.";
			{ Choice C; C.Text = "\"Mine, by tonight.\""; C.Roll = true; C.Skill = 0; C.Base = 0.3; C.Per = 0.07; C.Ok = 1; C.No = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"What if we both got rich?\""; C.Roll = true; C.Skill = 4; C.Base = 0.35; C.Per = 0.06; C.Ok = 3; C.No = 4; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Pay $n and cross the street"; C.Go = 5; C.Pay = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Leave quickly"; C.Go = 6; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "It takes about forty seconds. Marcus sits on the curb holding his jaw, and slides you a bag with his foot."; N.Goods = 12; N.Karma = -6; N.Xp = 0; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "It takes about forty seconds. You sit on the curb holding your jaw. They are oddly polite about it."; N.Hp = -30; N.Xp = 0; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "He thinks about it. \"One of mine goes with you. To watch.\" The one who goes with you turns out to be very good at carrying things."; N.Crew = 1; N.Xp = 4; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "They laugh so hard one of them has to hold a lamp post. On the way out somebody lifts some of your stock."; N.Lose = 0.2; }
		{ StoryNode& N = S.Nodes[5]; N.Text = "\"Pleasure,\" says Marcus, and holds an imaginary door for you."; }
		{ StoryNode& N = S.Nodes[6]; N.Text = "You remember an appointment. \"Tell them hi,\" he calls after you."; }
		return S;
	}
	static Story reporter_()
	{
		Story S; S.Id = "reporter"; S.Who = 5; S.At = {}; S.Pct = 0.03; S.Min = 400;
		S.Nodes.resize(7);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"I am writing about the street economy. No names. I pay $n for an hour, and I already know you are not a vacuum salesman.\"";
			{ Choice C; C.Text = "Tell her how it really works"; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Make up something magnificent"; C.Roll = true; C.Skill = 4; C.Base = 0.4; C.Per = 0.06; C.Ok = 2; C.No = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"What have you heard?\""; C.Roll = true; C.Skill = 3; C.Base = 0.4; C.Per = 0.06; C.Ok = 4; C.No = 5; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Decline"; C.Go = 6; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "She stops writing halfway through. \"You know this ends badly, right?\" The story runs on Sunday. It is good. It is a little too good."; N.Cash = 1; N.Karma = 4; N.Heat = 18; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "You describe a one-eyed kingpin named The Baker. The police spend a week looking for him."; N.Cash = 1; N.Heat = -25; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "\"The Baker,\" she repeats. \"With one eye.\" She closes the notebook and keeps the money."; N.Karma = -2; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "You ask better questions than she does. You leave knowing what the police captain had for lunch, and what the docks have coming in."; N.Tip = 2; N.Xp = 3; }
		{ StoryNode& N = S.Nodes[5]; N.Text = "\"That is not how interviews work,\" she says, not unkindly."; }
		{ StoryNode& N = S.Nodes[6]; N.Text = "She gives you a card. It says \"in case you change your mind\", which you suspect she had printed."; }
		return S;
	}
	static Story parcel_()
	{
		Story S; S.Id = "parcel"; S.Who = 6; S.At = {}; S.Pct = 0.05; S.Min = 400;
		S.Nodes.resize(5);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"Hold this for two stops. Do not open it. A woman in a green hat will give you $n.\" He gets off before you can answer. The parcel is warm.";
			{ Choice C; C.Text = "Hold it and wait"; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Open it"; C.Roll = true; C.Skill = -1; C.Base = 0.5; C.Per = 0; C.Ok = 2; C.No = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Leave it on the seat"; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "Two stops. A woman in a green hat. She smells the parcel, closes her eyes, and pays. \"He remembered,\" she says."; N.Cash = 1; N.Karma = 3; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "It is stock. Good stock. At the next stop you see a green hat on the platform, and you see it see you. You keep moving."; N.Goods = 15; N.Karma = -8; N.Heat = 8; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "It is a birthday cake. It says WELCOME HOME, MA. You try to close it again. You cannot close it again."; N.Karma = -8; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "Behind you, somebody else picks it up. You will wonder about this at strange times."; }
		return S;
	}
	static Story dice_()
	{
		Story S; S.Id = "dice"; S.Who = 7; S.At = {1, 5, 0}; S.Pct = 0.05; S.Min = 300;
		S.Nodes.resize(6);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"Back room, six chairs, one of them empty.\" Benny says it like a weather report. It is $n to sit down.";
			{ Choice C; C.Text = "Sit and play it straight"; C.Pay = 1; C.Roll = true; C.Skill = 3; C.Base = 0.35; C.Per = 0.06; C.Ok = 1; C.No = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Sit and palm a card"; C.Pay = 1; C.Roll = true; C.Skill = 2; C.Base = 0.4; C.Per = 0.06; C.Ok = 3; C.No = 4; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Not tonight"; C.Go = 5; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "You fold when you should and bet when you should. It is the dullest triumph of your life."; N.Cash = 2.5; N.Xp = 3; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "Two pair. Beaten by the man who has been asking everybody what a flush is."; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "Nobody sees. Benny, who sees everything, walks you to the door. \"Do not come back,\" he says, warmly."; N.Cash = 4; N.Karma = -6; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "The card falls out of your sleeve and lands face up. Everybody looks at it. It was not even a good card."; N.Hp = -25; N.Karma = -4; }
		{ StoryNode& N = S.Nodes[5]; N.Text = "\"Smart,\" says Benny, disappointed."; }
		return S;
	}
	static Story ex_()
	{
		Story S; S.Id = "ex"; S.Who = 8; S.At = {};
		S.Nodes.resize(5);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"Oh, you have got to be kidding me.\" Toni. Same laugh, not laughing. \"Two years. You went out for milk.\"";
			{ Choice C; C.Text = "\"I am sorry. You deserved better.\""; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"The line was very long.\""; C.Roll = true; C.Skill = 4; C.Base = 0.3; C.Per = 0.07; C.Ok = 2; C.No = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"You must be thinking of my twin.\""; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "She looks for the trick and cannot find one. \"Huh,\" she says. She still has your old lining, the one with all the extra pockets. \"Take it. It is haunting my closet.\""; N.Karma = 8; N.Coat = 8; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "It gets her. She is furious that it gets her. You have coffee, and she tells you what her brother at the docks has been saying."; N.Tip = 1; N.Xp = 4; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "You had that one coming for two years. The whole car agrees, out loud."; N.Hp = -8; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "\"Your twin has your scar,\" she says. The doors close between you, which is the kindest thing that could happen."; N.Karma = -3; }
		return S;
	}
	static Story zelda_()
	{
		Story S; S.Id = "zelda"; S.Who = 9; S.At = {4}; S.Pct = 0.01; S.Min = 100;
		S.Nodes.resize(6);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"Zelda sees all. Zelda sees that you have $n.\" There is a crystal ball, and behind it, a police radio.";
			{ Choice C; C.Text = "Pay for a reading"; C.Go = 1; C.Pay = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Is that a police radio?\""; C.Roll = true; C.Skill = 3; C.Base = 0.5; C.Per = 0.05; C.Ok = 2; C.No = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Tell me something real.\""; C.Go = 4; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Leave"; C.Go = 5; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "She closes her eyes and mutters a borough, a day and a price. It is very specific for the spirit world."; N.Tip = 1; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "A pause. The accent goes. \"Fine. Look, hon, they are nowhere near you today. Take the long way home and you will be clear by Thursday.\""; N.Heat = -20; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "\"Zelda curses your shoes,\" she says. On the way out you step in something."; N.Karma = -1; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "She puts the ball away. \"You count your money at night to get to sleep. It has stopped working.\" She does not charge you."; N.Karma = 4; N.Xp = 4; }
		{ StoryNode& N = S.Nodes[5]; N.Text = "\"Zelda knew you would.\""; }
		return S;
	}
	static Story accountant_()
	{
		Story S; S.Id = "accountant"; S.Who = 10; S.At = {}; S.Debt = true; S.Pct = 0.03; S.Min = 500;
		S.Nodes.resize(7);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"I keep the books for a man you owe money to.\" He is sweating through a good shirt. \"For $n, I could misplace part of a number.\"";
			{ Choice C; C.Text = "Pay him"; C.Pay = 1; C.Roll = true; C.Skill = 3; C.Base = 0.55; C.Per = 0.04; C.Ok = 1; C.No = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Tell the shark"; C.Go = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Why are you doing this, Walt?\""; C.Go = 4; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Never met you.\""; C.Go = 6; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "You check his arithmetic, and it is beautiful. A third of what you owe stops ever having existed."; N.Debt = -0.33; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "Walt has a boss, and the boss has a sense of humor. Your number goes up instead."; N.Debt = 0.1; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "The shark thanks you and takes something off your debt. You do not see Walt on the train again."; N.Debt = -0.25; N.Karma = -20; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "\"My daughter plays the cello,\" he says. \"Somewhere else, far away. I need the fare.\"";
			{ Choice C; C.Text = "Give him $n and ask for nothing"; C.Go = 5; C.Pay = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Wish him well"; C.Go = 6; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[5]; N.Text = "Two days later a postcard comes with no name on it, only a cello. Your debt has a coffee ring on it, and is somewhat smaller."; N.Karma = 15; N.Debt = -0.2; }
		{ StoryNode& N = S.Nodes[6]; N.Text = "He nods and gets off one stop early, looking over his shoulder."; }
		return S;
	}
	static Story fixer_()
	{
		Story S; S.Id = "fixer"; S.Who = 11; S.At = {5}; S.Pct = 0.05; S.Min = 500;
		S.Nodes.resize(6);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"My guy got stuck in an elevator. You look like you can take a punch. Three rounds, in a basement, cash. Interested?\"";
			{ Choice C; C.Text = "Fight to win"; C.Roll = true; C.Skill = 0; C.Base = 0.3; C.Per = 0.07; C.Ok = 1; C.No = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"How much to fall down?\""; C.Go = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Outlast him"; C.Go = 4; C.NeedSkill = 1; C.Need = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "No thanks"; C.Go = 5; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "He is bigger than you, and slower, and then he is horizontal. Sal looks at you the way other people look at sunsets."; N.Cash = 2; N.Hp = -10; N.Xp = 0; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "You are winning until you are looking at the ceiling. It is a nice ceiling. Pressed tin."; N.Hp = -35; N.Cash = 0.3; N.Xp = 1; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "Second round, left hook, down you go. You sell it. An old man in the front row tears up his ticket and does not get up for a while."; N.Cash = 1.5; N.Karma = -10; N.Hp = -8; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "You do not hit him once. In the third round he sits down by himself and asks if you are all right."; N.Cash = 1.5; N.Karma = 5; N.Xp = 1; }
		{ StoryNode& N = S.Nodes[5]; N.Text = "\"Smart. Ugly, but smart,\" says Sal, who is one of those."; }
		return S;
	}
	static Story ferry_()
	{
		Story S; S.Id = "ferry"; S.Who = 12; S.At = {7}; S.Pct = 0.04; S.Min = 400;
		S.Nodes.resize(6);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"I am one hand short and I have forty crates. They are not on any list, so do not ask me for one.\" The Catalina boat leans, politely.";
			{ Choice C; C.Text = "Load the crates"; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"What is in them?\""; C.Go = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Watch the water"; C.Go = 5; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "Forty crates. You feel every one. She pays in cash, and calls you \"sailor\" as if it had been decided."; N.Cash = 1; N.Xp = 0; N.Hp = -5; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "She thinks about it, then opens one. Library books. \"The city was going to pulp them. My sister runs a school.\" She waits to see what you will do.";
			{ Choice C; C.Text = "Load them for free"; C.Go = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Ask for double"; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[3]; N.Text = "You load all forty, and she lets you steer for a minute and a half. You are smiling. You hope nobody saw."; N.Karma = 14; N.Hp = 10; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "She pays it. She does not call you \"sailor\"."; N.Cash = 2; N.Karma = -9; }
		{ StoryNode& N = S.Nodes[5]; N.Text = "Gulls, diesel, the skyline getting smaller. For once nobody wants anything from you."; N.Hp = 12; N.Heat = -5; }
		return S;
	}
	static Story startup_()
	{
		Story S; S.Id = "startup"; S.Who = 13; S.At = {}; S.Pct = 0.05; S.Min = 500;
		S.Nodes.resize(6);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"Okay, so, picture a bicycle, but for soup.\" Kevin was in your dormitory. He has a binder. \"I just need $n.\"";
			{ Choice C; C.Text = "Invest $n"; C.Go = 2; C.Pay = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Read the binder first"; C.Go = 1; C.NeedSkill = 3; C.Need = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Kevin. No.\""; C.Go = 5; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "The soup part is nonsense. The part about delivery routes is genuinely clever. He has buried it on page forty.";
			{ Choice C; C.Text = "Invest, and tell him to drop the soup"; C.Go = 3; C.Pay = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Tell him about page forty, for free"; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[2]; N.Text = "\"You will not regret this!\" he shouts, dropping the binder on the tracks."; N.Flag = "soup"; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "He stares at page forty as if somebody else had written it. \"Just the bikes,\" he says slowly."; N.Flag = "bikes"; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "He hugs you before you can stop him. People are looking."; N.Karma = 8; N.Xp = 3; }
		{ StoryNode& N = S.Nodes[5]; N.Text = "\"That is what the bank said,\" says Kevin. \"And the other bank.\""; }
		return S;
	}
	static Story soup_()
	{
		Story S; S.Id = "soup"; S.Who = 13; S.At = {}; S.After = "soup"; S.Wait = 4; S.Pct = 0.05; S.Min = 500;
		S.Nodes.resize(4);
		{ StoryNode& N = S.Nodes[0]; N.Text = "Kevin has a burn on one hand and is somehow happier than you have ever seen him. \"So! There is news.\"";
			{ Choice C; C.Text = "\"Good news?\""; C.Roll = true; C.Skill = -1; C.Base = 0.3; C.Per = 0; C.Ok = 1; C.No = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Just give me what is left.\""; C.Go = 3; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "\"A soup company bought it so that nobody would ever do it again!\" He hands you a check. It is a real check."; N.Cash = 5; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "\"It turns out soup has momentum.\" He gives you a branded ladle. You own a ladle."; N.Karma = 2; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "He empties his pockets into your hand without complaining. There is a button in there."; N.Cash = 0.5; N.Karma = -4; }
		return S;
	}
	static Story bikes_()
	{
		Story S; S.Id = "bikes"; S.Who = 13; S.At = {}; S.After = "bikes"; S.Wait = 4; S.Pct = 0.05; S.Min = 500;
		S.Nodes.resize(3);
		{ StoryNode& N = S.Nodes[0]; N.Text = "Kevin has a jacket with a logo on it. \"Sixty riders! They go everywhere! Nobody ever looks at them!\" He hears himself. \"Oh. Oh no.\"";
			{ Choice C; C.Text = "Take your share of the profit"; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"I could use a few of those riders.\""; C.Go = 2; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "He has your cut in a folder, with a chart. You feel something unfamiliar. It may be pride."; N.Cash = 4; N.Karma = 3; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "He looks at his shoes for a while. \"Two,\" he says. \"And I do not want to know.\""; N.Crew = 2; N.Karma = -6; }
		return S;
	}
	static Story pigeon_()
	{
		Story S; S.Id = "pigeon"; S.Who = 14; S.At = {2, 3, 4};
		S.Nodes.resize(6);
		{ StoryNode& N = S.Nodes[0]; N.Text = "He is entirely covered in pigeons, and seems to be expecting you. \"They have been talking about you,\" he says.";
			{ Choice C; C.Text = "\"What are they saying?\""; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Hold out your arms"; C.Go = 4; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Back away slowly"; C.Go = 5; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "\"That one says you are kinder than you pretend. That one says you are worse.\" He listens. \"That one just wants the sandwich.\"";
			{ Choice C; C.Text = "Give up the sandwich"; C.Go = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Which one is right?\""; C.Go = 3; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[2]; N.Text = "A pigeon drops something shiny in your hand. Then another does. You decide never to tell anyone about this."; N.Cash = 0.5; N.Karma = 5; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "\"Ha,\" says the pigeon man. \"It is only Tuesday.\""; N.Xp = 3; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "Eleven pigeons. You stand there for quite a long time. Two policemen walk past, and very clearly decide not to."; N.Heat = -15; N.Hp = 5; }
		{ StoryNode& N = S.Nodes[5]; N.Text = "One of them follows you for six blocks. On foot."; }
		return S;
	}
	static Story tourists_()
	{
		Story S; S.Id = "tourists"; S.Who = 15; S.At = {1, 2, 3, 4}; S.Pct = 0.03; S.Min = 300;
		S.Nodes.resize(8);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"Hello! We look for the famous sign on the hill. Also we would like to know, is it for sale? This is a joke that we have read about.\"";
			{ Choice C; C.Text = "Show them the way"; C.Go = 1; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Funny you should ask.\""; C.Roll = true; C.Skill = 4; C.Base = 0.25; C.Per = 0.07; C.Ok = 2; C.No = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Offer to take their photo"; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "You take them up the good trail, at sunset. They cannot get over it. After a minute, looking at it with them, neither can you."; N.Karma = 7; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "You sell them the second L. You draw the deed on a napkin, and they pay like it is one."; N.Cash = 2; N.Karma = -7; N.Xp = 4; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "They laugh for a very long time, tell you it is just like in the book, and leave without paying you anything."; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "It is a very good camera.";
			{ Choice C; C.Text = "Take the photo and hand it back"; C.Go = 5; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Take the camera"; C.Roll = true; C.Skill = 2; C.Base = 0.55; C.Per = 0.05; C.Ok = 6; C.No = 7; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[5]; N.Text = "They insist you are in the next one. Somewhere in Norway, you are on a mantelpiece."; N.Karma = 6; }
		{ StoryNode& N = S.Nodes[6]; N.Text = "You are gone before the smile leaves their faces. That is the part you will remember."; N.Cash = 1.5; N.Karma = -14; N.Heat = 6; }
		{ StoryNode& N = S.Nodes[7]; N.Text = "You get four steps. Gunnar, it turns out, plays handball for the national team."; N.Hp = -15; N.Karma = -10; }
		return S;
	}
	static Story chen_()
	{
		Story S; S.Id = "chen"; S.Who = 16; S.At = {3, 6}; S.Pct = 0.03; S.Min = 400;
		S.Nodes.resize(5);
		{ StoryNode& N = S.Nodes[0]; N.Text = "\"You know every shortcut in this city, do not pretend you do not.\" She is holding a small cooler. \"Fourteen minutes. It is for a nine-year-old.\"";
			{ Choice C; C.Text = "Run"; C.Roll = true; C.Skill = 2; C.Base = 0.5; C.Per = 0.05; C.Ok = 1; C.No = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"What does it pay?\""; C.Go = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"Call an ambulance.\""; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "Eleven minutes. You do not remember the stairs. A nurse takes the cooler and does not say thank you, because she is already running."; N.Karma = 18; N.Xp = 2; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "Seventeen minutes, but they had stretched it. \"She will be fine,\" says Dr. Chen, much later. \"Sit down before you fall down.\""; N.Karma = 10; N.Xp = 2; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "She looks at you for one second longer than is comfortable. \"$n,\" she says. You run it, and you are paid, and she never asks you again."; N.Cash = 1; N.Karma = -3; N.Xp = 2; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "\"I did,\" she says. She is already asking somebody else."; N.Karma = -6; }
		return S;
	}
	static Story wedding_()
	{
		Story S; S.Id = "wedding"; S.Who = 17; S.At = {5, 6, 1, 7};
		S.Nodes.resize(5);
		{ StoryNode& N = S.Nodes[0]; N.Text = "You ducked into a hall to get out of the heat. There is a band. The bride grabs your arm. \"You are Denny's side, right? You are doing the toast.\"";
			{ Choice C; C.Text = "Give the toast"; C.Roll = true; C.Skill = 4; C.Base = 0.4; C.Per = 0.06; C.Ok = 1; C.No = 2; N.Choices.push_back(C); }
			{ Choice C; C.Text = "\"I have never met Denny.\""; C.Go = 3; N.Choices.push_back(C); }
			{ Choice C; C.Text = "Work the coat check"; C.Go = 4; N.Choices.push_back(C); } }
		{ StoryNode& N = S.Nodes[1]; N.Text = "You talk about love for three minutes, and find you have opinions. An uncle weeps. An uncle always weeps. Six people slip you an envelope."; N.Cash = 1; N.Hp = 15; N.Xp = 4; }
		{ StoryNode& N = S.Nodes[2]; N.Text = "You call him Danny. Then David. Somebody turns off the microphone. Somebody else turns off the lights."; N.Hp = -5; N.Karma = -1; }
		{ StoryNode& N = S.Nodes[3]; N.Text = "\"Neither have half these people,\" she says, and puts a plate in your hand. You dance with someone's grandmother until midnight."; N.Hp = 25; N.Karma = 3; }
		{ StoryNode& N = S.Nodes[4]; N.Text = "Two hundred coats, four hundred pockets, and a band loud enough to cover it."; N.Cash = 2; N.Karma = -14; }
		return S;
	}
	const std::vector<Story>& Stories() { static const std::vector<Story> All = {dolores_(), dolores2_(), rookie_(), rookie2_(), chess_(), sax_(), sax2_(), corner_(), reporter_(), parcel_(), dice_(), ex_(), zelda_(), accountant_(), fixer_(), ferry_(), startup_(), soup_(), bikes_(), pigeon_(), tourists_(), chen_(), wedding_()}; return All; }
}
