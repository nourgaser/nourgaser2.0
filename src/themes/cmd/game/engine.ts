// CMD Hero Fights -- faithful TypeScript port of the original C++ console game
// ("Created with love by Nour Algendi - 2020"). Texts, numbers, order, pacing and
// quirks are kept as in the original source on purpose; see README.md next to this
// file for the (very few) deliberate deviations.

export interface Stdin {
	/** cin >> std::string */
	token(): Promise<string>;
	/** std::getline(cin, s) */
	getline(): Promise<string>;
	/** cin.ignore(numeric_limits<streamsize>::max(), '\n') */
	ignoreLine(): Promise<void>;
}

export interface Platform {
	/** Console output (cout). Understands \n, \t and \b like the Windows console. */
	write(text: string): void;
	/** this_thread::sleep_for. Only called with ms > 0. */
	sleep(ms: number): Promise<void>;
	/** system("cls") */
	cls(): void;
	/** time(NULL): whole seconds. */
	time(): number;
	stdin: Stdin;
	/** Reduced motion: print slowPrint text at once instead of char by char. */
	instantText?: boolean;
	/** Reduced motion: skip the name-flicker of the "who goes first" shuffle. */
	skipShuffleFlicker?: boolean;
}

// Windows (MSVC) rand(): the original was written for the Windows console.
export function createGame(p: Platform): { main(): Promise<void> } {
	const cin = p.stdin;
	const out = (s: string) => p.write(s);
	const cls = () => p.cls();
	const time = () => p.time();
	let holdrand = 1;
	const srand = (seed: number) => { holdrand = seed >>> 0; };
	const rand = () => {
		holdrand = (Math.imul(holdrand, 214013) + 2531011) >>> 0;
		return (holdrand >>> 16) & 0x7fff;
	};
	const sl = async (ms: number) => { if (ms > 0) await p.sleep(ms); };
	const fround = Math.fround;
	// cout << round(float): prints like a C++ float with default precision.
	const cRound = (x: number) => (x < 0 ? -Math.round(-x) : Math.round(x));
	const fmtR = (x: number) => (Object.is(x, -0) ? "-0" : String(x));

	// Constants.
	const WARRIOR_MAX_HP = 310, WARRIOR_PHYSICAL_DAMAGE = 70, WARRIOR_MAGIC_DAMAGE = 0, WARRIOR_ARMOR = 20, WARRIOR_MAGICRES = 10, WARRIOR_DODGE_CHANCE = fround(0.2), WARRIOR_CRIT_CHANCE = fround(0.1);
	const MAGE_MAX_HP = 240, MAGE_PHYSICAL_DAMAGE = 0, MAGE_MAGIC_DAMAGE = 70, MAGE_ARMOR = 3, MAGE_MAGICRES = 10, MAGE_DODGE_CHANCE = fround(0.1), MAGE_CRIT_CHANCE = fround(0.1);
	const ROGUE_MAX_HP = 180, ROGUE_PHYSICAL_DAMAGE = 65, ROGUE_MAGIC_DAMAGE = 0, ROGUE_ARMOR = 5, ROGUE_MAGICRES = 5, ROGUE_DODGE_CHANCE = fround(0.35), ROGUE_CRIT_CHANCE = fround(0.5);
	const TANK_MAX_HP = 500, TANK_PHYSICAL_DAMAGE = 60, TANK_MAGIC_DAMAGE = 40, TANK_ARMOR = 50, TANK_MAGICRES = 50, TANK_DODGE_CHANCE = fround(0), TANK_CRIT_CHANCE = fround(0.2);
	const PSYCHIC_MAX_HP = 260, PSYCHIC_PHYSICAL_DAMAGE = 70, PSYCHIC_MAGIC_DAMAGE = 70, PSYCHIC_ARMOR = 10, PSYCHIC_MAGICRES = 10, PSYCHIC_DODGE_CHANCE = fround(0.2), PSYCHIC_CRIT_CHANCE = fround(0.25);
	const POTION_HEAL = 100;
	const TANK_RESBREAK_HEAL = 25, TANK_REGENRES_HPCOST = 150, TANK_THROWROCK_DAMAGE = 80, TANK_THROWROCK_HPCOST = 50, TANK_MAX_REFLECT = 80, TANK_BODYSLAM_DAMAGE = TANK_PHYSICAL_DAMAGE;
	const MAGE_MAX_MANA = 500, MAGE_STARTING_MANA = 250, MAGE_FIREBALL_DAMAGE = 50, MAGE_FIREBALL_MANACOST = 150, MAGE_SHOOTENERGY_MANACOST = 50, MAGE_UNLEASHENERGY_MANACOST = 500, MAGE_UNLEASHENERGY_DAMAGE = 300, MAGE_MANAGAIN = 100, MAGE_SHIELD_AMOUNT = 50, MAGE_MANAPERTURN = 50;

	const sp = async (text: string, charDelay = 8): Promise<void> => {
		if (p.instantText) { out(text); return; }
		for (const c of text) {
			out(c);
			await sl(charDelay);
		}
	};

	class Hero {
		private name = ""; private heroClass = ""; private lastAction = "";
		private health = 0; private physical_dmg = 0; private magic_dmg = 0; private armor = 0; private magic_res = 0; private mana = 0;
		private dodge_chance = 0; private crit_chance = 0;
		private charge = false; private fireball = false; private hiddenblade = false; private reflect = false; private throwrock = false; private regenres = false;
		private charged = false; private fireballed = false; private hiddenbladded = false; private reflected = false; private regenedres = false;
		private handgunAmmo = 2;
		private numofpotions = 1;
		private isturn = false;
		private isrevealed = false;
		private damageOverTime = 0;
		private ispoisoned = false; private isburning = false; private isshielded = false;
		private turnsPoisoned = 0; private turnsBurned = 0;

		getHealth() { return this.health; } setHealth(v: number) { this.health = Math.trunc(v); }
		getPhysicalDmg() { return this.physical_dmg; } setPhysicalDmg(v: number) { this.physical_dmg = Math.trunc(v); }
		getMagicDmg() { return this.magic_dmg; } setMagicDmg(v: number) { this.magic_dmg = Math.trunc(v); }
		getArmor() { return this.armor; } setArmor(v: number) { this.armor = Math.trunc(v); }
		getMagicRes() { return this.magic_res; } setMagicRes(v: number) { this.magic_res = Math.trunc(v); }
		getDodgeChance() { return this.dodge_chance; } setDodgeChance(v: number) { this.dodge_chance = fround(v); }
		getCritChance() { return this.crit_chance; } setCritChance(v: number) { this.crit_chance = fround(v); }
		getMana() { return this.mana; } setMana(v: number) { this.mana = Math.trunc(v); }
		canCharge() { return this.charge; } allowCharge(v: boolean) { this.charge = v; }
		canFireball() { return this.fireball; } allowFireball(v: boolean) { this.fireball = v; }
		canHiddenBlade() { return this.hiddenblade; } allowHiddenBlade(v: boolean) { this.hiddenblade = v; }
		canReflect() { return this.reflect; } allowReflect(v: boolean) { this.reflect = v; }
		canThrowRock() { return this.throwrock; } allowThrowRock(v: boolean) { this.throwrock = v; }
		canRegenRes() { return this.regenres; } allowRegenRes(v: boolean) { this.regenres = v; }
		isTurn() { return this.isturn; } takeTurn(v: boolean) { this.isturn = v; }
		isPoisoned() { return this.ispoisoned; } setPoison(v: boolean) { this.ispoisoned = v; }
		isBurning() { return this.isburning; } setBurn(v: boolean) { this.isburning = v; }
		isShielded() { return this.isshielded; } setShielded(v: boolean) { this.isshielded = v; }
		getTurnsPoisoned() { return this.turnsPoisoned; } setTurnsPoisoned(v: number) { this.turnsPoisoned = v; }
		getTurnsBurned() { return this.turnsBurned; } setTurnsBurned(v: number) { this.turnsBurned = v; }
		getHandgunAmmo() { return this.handgunAmmo; } setHandgunAmmo(v: number) { this.handgunAmmo = v; }
		getNumOfPotions() { return this.numofpotions; } setNumOfPotions(v: number) { this.numofpotions = v; }
		didCharge() { return this.charged; } setdidCharge(v: boolean) { this.charged = v; }
		didFireball() { return this.fireballed; } setdidFireball(v: boolean) { this.fireballed = v; }
		didHiddenBlade() { return this.hiddenbladded; } setdidHiddenBlade(v: boolean) { this.hiddenbladded = v; }
		didReflect() { return this.reflected; } setdidReflect(v: boolean) { this.reflected = v; }
		didRegenRes() { return this.regenedres; }
		// Original: void setdidRegenRes(bool regendres) { this->regenedres = regenedres; } (typo: assigns itself, so it never changes anything.)
		setdidRegenRes(_regendres: boolean) { this.regenedres = this.regenedres; }
		getName() { return this.name; } setName(v: string) { this.name = v; }
		getClass() { return this.heroClass; } setClass(v: string) { this.heroClass = v; }
		getLastAction() { return this.lastAction; } setLastAction(v: string) { this.lastAction = v; }
		getDamageOverTime() { return this.damageOverTime; } setDamageOverTime(v: number) { this.damageOverTime = v; }
		isRevealed() { return this.isrevealed; } setRevealed(v: boolean) { this.isrevealed = v; }

		async printStats() {
			await sl(50);
			out("" + "\n" + "*" + this.getName() + "*" + "\n");
			await sl(50);
			out("" + "Class: " + this.getClass() + "\n");
			await sl(50);
			out("" + "Health: " + this.getHealth() + "\n");
			if (this.getMana() != 0) {
				out("" + "Mana: " + this.getMana() + "\n");
				await sl(50);
			}
			await sl(50);
			out("" + "Physical Damage: " + this.getPhysicalDmg() + "\n");
			await sl(50);
			out("" + "Magic Damage: " + this.getMagicDmg() + "\n");
			await sl(50);
			out("" + "Armor: " + this.getArmor() + "\n");
			await sl(50);
			out("" + "Magic Resistance: " + this.getMagicRes() + "\n");
			await sl(50);
			out("" + "Dodge Chance: " + fmtR(cRound(fround(100 * this.getDodgeChance()))) + "%" + "\n");
			await sl(50);
			out("" + "Crit Chance: " + fmtR(cRound(fround(100 * this.getCritChance()))) + "%" + "\n");
			await sl(50);
		}

		setAllStats(hp: number, ad: number, ap: number, armor: number, magicres: number, dodge: number, crit: number, mana = 0) {
			this.setHealth(hp); this.setPhysicalDmg(ad); this.setMagicDmg(ap); this.setArmor(armor); this.setMagicRes(magicres); this.setDodgeChance(dodge); this.setCritChance(crit); this.setMana(mana);
		}

		constructor(name: string, heroClass: string) {
			this.name = name;
			this.heroClass = heroClass;
			if (this.heroClass == "6" || this.heroClass == "(6)" || this.heroClass == "Random" || this.heroClass == "random") {
				srand(time());
				this.setClass(String((rand() % 5) + 1));
			}
			if (this.heroClass == "1" || this.heroClass == "(1)" || this.heroClass == "Warrior" || this.heroClass == "warrior") {
				this.setClass("warrior");
				this.allowCharge(true);
				this.setAllStats(WARRIOR_MAX_HP, WARRIOR_PHYSICAL_DAMAGE, WARRIOR_MAGIC_DAMAGE, WARRIOR_ARMOR, WARRIOR_MAGICRES, WARRIOR_DODGE_CHANCE, WARRIOR_CRIT_CHANCE);
			} else if (this.heroClass == "2" || this.heroClass == "(2)" || this.heroClass == "Mage" || this.heroClass == "mage") {
				this.setClass("mage");
				this.allowFireball(true);
				this.setAllStats(MAGE_MAX_HP, MAGE_PHYSICAL_DAMAGE, MAGE_MAGIC_DAMAGE, MAGE_ARMOR, MAGE_MAGICRES, MAGE_DODGE_CHANCE, MAGE_CRIT_CHANCE, MAGE_STARTING_MANA);
			} else if (this.heroClass == "3" || this.heroClass == "(3)" || this.heroClass == "Rogue" || this.heroClass == "rogue") {
				this.setClass("rogue");
				this.allowHiddenBlade(true);
				this.setAllStats(ROGUE_MAX_HP, ROGUE_PHYSICAL_DAMAGE, ROGUE_MAGIC_DAMAGE, ROGUE_ARMOR, ROGUE_MAGICRES, ROGUE_DODGE_CHANCE, ROGUE_CRIT_CHANCE);
			} else if (this.heroClass == "4" || this.heroClass == "(4)" || this.heroClass == "Tank" || this.heroClass == "tank") {
				this.setClass("tank");
				this.allowReflect(true);
				this.setdidRegenRes(false);
				this.setAllStats(TANK_MAX_HP, TANK_PHYSICAL_DAMAGE, TANK_MAGIC_DAMAGE, TANK_ARMOR, TANK_MAGICRES, TANK_DODGE_CHANCE, TANK_CRIT_CHANCE);
			} else if (this.heroClass == "5" || this.heroClass == "(5)" || this.heroClass == "Psychic" || this.heroClass == "psychic") {
				this.setClass("psychic");
				this.setAllStats(PSYCHIC_MAX_HP, PSYCHIC_PHYSICAL_DAMAGE, PSYCHIC_MAGIC_DAMAGE, PSYCHIC_ARMOR, PSYCHIC_MAGICRES, PSYCHIC_DODGE_CHANCE, PSYCHIC_CRIT_CHANCE);
			}
		}
	}

	class Battle {
		private turn = 1;
		private lastresult = "";
		getTurn() { return this.turn; } setTurn(turn: number) { this.turn = turn; }
		getLastResult() { return this.lastresult; } setLastResult(v: string) { this.lastresult = v; }
		resultLog: string[] = ["NULL(first turn)"];

	async takeTurn(attacker: Hero, defender: Hero)
	{
		//Turn cycling.
		attacker.takeTurn(false);
		defender.takeTurn(true);

		//RNG elements + things that happen every turn.
		let crit: boolean = false, dodge: boolean = false;
		srand(time());
		if (((rand() % 100) + 1) <= Math.fround(100 * attacker.getCritChance()))
			crit = true;
		await sl(1005);
		srand(time());
		if (((rand() % 100) + 1) <= Math.fround(100 * defender.getDodgeChance()))
			dodge = true;
		let damageDealt: number;
		if (crit == true) attacker.setRevealed(true);

		//Turn start.
		if (attacker.isPoisoned() == false && attacker.isBurning() == false) await sp("Turn " + String(this.getTurn()) + " - " + attacker.getName() + " - " + String(attacker.getHealth()) + " HP\n" + defender.getName() + " has " + String(defender.getHealth()) + " HP.\n");
		else if (attacker.isPoisoned() == true)
		{
			attacker.setTurnsPoisoned(attacker.getTurnsPoisoned() + 1);
			if (Math.fround(attacker.getHealth() / 10.0) < 100.0 && Math.fround(attacker.getHealth() / 10.0) >= 10.0)
			{
				await sp("Turn " + String(this.getTurn()) + " - " + attacker.getName() + " - " + String(attacker.getHealth()) + "\b\b\b");
				await sl(500);
				attacker.setHealth(attacker.getHealth() - defender.getDamageOverTime());
				if (attacker.getHealth() < 0) attacker.setHealth(0);
				await sp(String(attacker.getHealth()) + " HP - Poisoned\n" + defender.getName() + " has " + String(defender.getHealth()) + " HP\n");
			}
			else if (Math.fround(attacker.getHealth() / 10.0) < 10.0 && Math.fround(attacker.getHealth() / 10.0) >= 1.0) 
			{
				await sp("Turn " + String(this.getTurn()) + " - " + attacker.getName() + " - " + String(attacker.getHealth()) + "\b\b");
				await sl(500);
				attacker.setHealth(attacker.getHealth() - defender.getDamageOverTime());
				if (attacker.getHealth() < 0) attacker.setHealth(0);
				await sp(String(attacker.getHealth()) + " HP - Poisoned\n" + defender.getName() + " has " + String(defender.getHealth()) + " HP\n");
			}
			else if (Math.fround(attacker.getHealth() / 10.0) < 1) 
			{
				await sp("Turn " + String(this.getTurn()) + " - " + attacker.getName() + " - " + String(attacker.getHealth()) + "\b");
				await sl(500);
				attacker.setHealth(attacker.getHealth() - defender.getDamageOverTime());
				if (attacker.getHealth() < 0) attacker.setHealth(0);
				await sp(String(attacker.getHealth()) + " HP - Poisoned\n" + defender.getName() + " has " + String(defender.getHealth()) + " HP\n");
			}
			if (attacker.getHealth() == 0)
			{
				await sl(1000);
				await sp("\nYou died from poison...\n\n", 150);
				await sl(2000);
			}
		}
		else if (attacker.isBurning() == true)
		{
			attacker.setTurnsBurned(attacker.getTurnsBurned() + 1);
			if (Math.fround(attacker.getHealth() / 10.0) < 100.0 && Math.fround(attacker.getHealth() / 10.0) >= 10.0)
			{
				await sp("Turn " + String(this.getTurn()) + " - " + attacker.getName() + " - " + String(attacker.getHealth()) + "\b\b\b");
				await sl(500);
				attacker.setHealth(attacker.getHealth() - defender.getDamageOverTime());
				if (attacker.getHealth() < 0) attacker.setHealth(0);
				await sp(String(attacker.getHealth()) + " HP - Burning\n" + defender.getName() + " has " + String(defender.getHealth()) + " HP\n");
			}
			else if (Math.fround(attacker.getHealth() / 10.0) < 10.0 && Math.fround(attacker.getHealth() / 10.0) >= 1.0)
			{
				await sp("Turn " + String(this.getTurn()) + " - " + attacker.getName() + " - " + String(attacker.getHealth()) + "\b\b");
				await sl(500);
				attacker.setHealth(attacker.getHealth() - defender.getDamageOverTime());
				if (attacker.getHealth() < 0) attacker.setHealth(0);
				await sp(String(attacker.getHealth()) + " HP - Burning\n" + defender.getName() + " has " + String(defender.getHealth()) + " HP\n");
			}
			else if (Math.fround(attacker.getHealth() / 10.0) < 1)
			{
				await sp("Turn " + String(this.getTurn()) + " - " + attacker.getName() + " - " + String(attacker.getHealth()) + "\b");
				await sl(500);
				attacker.setHealth(attacker.getHealth() - defender.getDamageOverTime());
				if (attacker.getHealth() < 0) attacker.setHealth(0);
				await sp(String(attacker.getHealth()) + " HP - Burning\n" + defender.getName() + " has " + String(defender.getHealth()) + " HP\n");
			}
			if (attacker.getHealth() == 0)
			{
				await sl(1000);
				await sp("\nYou burned to death...\n\n", 150);
				await sl(2000);
			}
		}
		
		if (attacker.getHealth() != 0)
		{
			await sl(500);
			let action: string;
			await sp("\nAvailable actions:\n\n");
			await sl(500);

			//Player actions based on their class.
			if (attacker.getClass() == "warrior")
			{
				if (attacker.getHealth() <= Math.round(WARRIOR_MAX_HP * 0.3) && attacker.didCharge() == false) attacker.allowCharge(true);
				else attacker.allowCharge(false);
				//Available actions.
				{
					out("" + "/sword_attack\t(20-60 physical damage)\n");
					await sl(50);
					if (attacker.getNumOfPotions() > 0 && attacker.getHealth() < WARRIOR_MAX_HP)
					{
						out("" + ("/use_potion\theals "+ String(POTION_HEAL) + " HP, and removes poison and burn effects.\n"));
						await sl(50);
					}
					out("" + "/hunker_down\tincrease dodge chance\n");
					await sl(50);
					out("" + "/stats\tview your stats\n");
					await sl(50);
					out("" + "/battle_log\n");
					await sl(50);
					out("" + "/help\n");
					await sl(50);
					if (attacker.canCharge() == true) out("" + "\n/chaarge!\tYou are below 30% HP, charge at the enemy to deal extra damage, and gain an take the next turn.\n");
				}

				//Input validation, and non-turn-endning actions for warrior.
				while (true)
				{
					await sp("\nWhat would you like to do, " + attacker.getName() + "?\n");
					action = await cin.token();
					if (action == "/stats")
					{
						await attacker.printStats();
					}
					else if (action == "/battle_log")
					{
						out("" + "**Battle log**\n\n");
						for (let i = 1; i < this.getTurn(); i++)
						{
							out("" + (this.resultLog[i]) + "\n");
						}
					}
					else if (action == "/help")
					{
						await sp("Available actions:\n\n");
						await sl(200);
						out("" + "/sword_attack\t(20-60 physical damage)\n/hunker_down\n");
						if (attacker.getNumOfPotions() > 0) out("" + "/use_potion\n");
						out("" + "/stats\n/battle_log\n");
						if (attacker.canCharge() == true) out("" + "\n/chaarge!");
					}
					else if (action == "/use_potion" && ((attacker.getNumOfPotions() <= 0) || attacker.getHealth() == WARRIOR_MAX_HP))
					{
						if (attacker.getNumOfPotions() <= 0)await sp("You're out of potions.\n");
						else if (attacker.getHealth() == WARRIOR_MAX_HP)await sp("You're at full health.\n");
						else await sp("You're at full HP, and you're out of potions.\n");
						await sl(100);
					}
					else if (action == "/chaarge!" && attacker.canCharge() == false)
					{
						if (attacker.didCharge() == false) await sp("You're not angry enough yet.\n");
						else if (attacker.didCharge() == true) await sp("You're too tired to chaarge again...\n");
					}
					else if (action == "/chaarge!" || action == "/sword_attack" || action == "/hunker_down" || action == "/use_potion") break;
					else if (false)
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
					else
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
				}

				//Turn-ending actions for warrior.
				if (action == "/sword_attack")
				{
					if (dodge == true)
					{
						await sp(attacker.getName() + " swings his sword at " + defender.getName() + " and misses.\n");
						if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " swung his sword at " + defender.getName() + " and missed.\n");
						else this.setLastResult(attacker.getName() + " tried to attack " + defender.getName() + " with something sharp but missed.\n");
					}
					else if (crit == true && !dodge)
					{
						damageDealt = ((rand() % (2 * attacker.getPhysicalDmg())) + 42) - defender.getArmor();
						if (defender.getClass() == "tank" && defender.getArmor() > 0)
						{
							damageDealt = ((rand() % (2 * attacker.getPhysicalDmg())) + 42);
							let reflectedDamage = damageDealt - defender.getArmor();
							if (reflectedDamage > 0)
							{
								await sp(attacker.getName() + " tries to attack " + defender.getName() + " with a sword, but it reflects off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
								attacker.setHealth(attacker.getHealth() - reflectedDamage);
								defender.setArmor(defender.getArmor() - reflectedDamage);
								if (defender.getArmor() < 0) defender.setArmor(0);
								this.setLastResult(attacker.getName() + " tried to attack " + defender.getName() + " with a sword, but it reflected off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
							}
							else if (reflectedDamage <= 0)
							{
								await sp(attacker.getName() + " tries to attack " + defender.getName() + " with a sword, but it seems too weak to break through their resistances.\n");
								this.setLastResult(attacker.getName() + " tried to attack " + defender.getName() + " with a sword, but it seems to have been too weak to break through their resistances.\n");
							}
						}
						else
						{
							defender.setHealth(defender.getHealth() - damageDealt);
							await sp(attacker.getName() + " swings his sword at " + defender.getName() + " and deals " + String(damageDealt) + " crit damage.\n");
							this.setLastResult(attacker.getName() + " swung his sword at " + defender.getName() + " and dealt " + String(damageDealt) + " crit damage.\n");
							attacker.setRevealed(true);
						}
					}
					else
					{
						damageDealt = ((rand() % (attacker.getPhysicalDmg())) + 21) - defender.getArmor();
						if (defender.getClass() == "tank" && defender.getArmor() > 0)
						{
							damageDealt = ((rand() % (attacker.getPhysicalDmg())) + 21);
							let reflectedDamage = damageDealt - defender.getArmor();
							if (reflectedDamage > 0)
							{
								await sp(attacker.getName() + " tries to attack " + defender.getName() + " with a sword, but it reflects off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
								attacker.setHealth(attacker.getHealth() - reflectedDamage);
								defender.setArmor(defender.getArmor() - reflectedDamage);
								if (defender.getArmor() < 0) defender.setArmor(0);
								this.setLastResult(attacker.getName() + " tried to attack " + defender.getName() + " with a sword, but it reflected off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
							}
							else if (reflectedDamage <= 0)
							{
								await sp(attacker.getName() + " tries to attack " + defender.getName() + " with a sword, but it seems too weak to break through their resistances.\n");
								this.setLastResult(attacker.getName() + " tried to attack " + defender.getName() + " with a sword, but it seems to have been too weak to break through their resistances.\n");
							}
						}
						else
						{
							defender.setHealth(defender.getHealth() - damageDealt);
							await sp(attacker.getName() + " swings his sword at " + defender.getName() + " and deals " + String(damageDealt) + " damage.\n");
							if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " swung his sword at " + defender.getName() + " and dealt " + String(damageDealt) + " damage.\n");
							else this.setLastResult(attacker.getName() + " attacked " + defender.getName() + " with something sharp and dealt " + String(damageDealt) + " damage.\n");
						}
					}
					attacker.setLastAction("/sword_attack");
				}
				else if (action == "/use_potion")
				{
					attacker.setHealth(attacker.getHealth() + POTION_HEAL);
					if (attacker.getHealth() > WARRIOR_MAX_HP) attacker.setHealth(WARRIOR_MAX_HP);
					await sp("You have recovered 100 HP, and are now at " + String(attacker.getHealth()) + " HP.\n");
					if (attacker.isPoisoned() == true)
					{
						attacker.setPoison(false);
						await sp("You are no longer poisoned.\n");
					}
					if (attacker.isBurning() == true)
					{
						attacker.setBurn(false);
						attacker.setTurnsBurned(2);
					}
					this.setLastResult(attacker.getName() + " doesn't seem to have done anything...\n");
					attacker.setLastAction("/use_potion");
					if ( attacker.getNumOfPotions() != 0) attacker.setNumOfPotions(attacker.getNumOfPotions() - 1);
				}
				else if (action == "/hunker_down")
				{
					attacker.setDodgeChance(attacker.getDodgeChance() + 0.25);
					this.setLastResult(attacker.getName() + " doesn't seem to have done anything...\n");
					attacker.setLastAction("/hunker_down");
				}
				else if (action == "/chaarge!" && attacker.canCharge() == true)
				{
					attacker.setdidCharge(true);
					attacker.takeTurn(true);
					defender.takeTurn(false);
					attacker.setRevealed(true);
					if (dodge == true)
					{
						await sp(attacker.getName() + " charges, running at " + defender.getName() + " and misses, running right past and falling to the ground.\n");
						this.setLastResult(attacker.getName() + " charged, running at " + defender.getName() + ", but missed completely and fell down. But he returned angry to force an extra turn.\n");
					}
					else if (crit == true && !dodge)
					{
						damageDealt = ((rand() % 2 * Math.round(1.4 * attacker.getPhysicalDmg())) + 70) - defender.getArmor();
						defender.setHealth(defender.getHealth() - damageDealt);
						await sp(attacker.getName() + " charges at  " + defender.getName() + " and slams into them dealing " + String(damageDealt) + " crit damage.\n");
						this.setLastResult(attacker.getName() + " charged at " + defender.getName() + " and slammed into them dealing " + String(damageDealt) + " crit damage. Then forced an extra turn.\n");
					}
					else
					{
						damageDealt = ((rand() % Math.round(1.4 * attacker.getPhysicalDmg())) + 35) - defender.getArmor();
						defender.setHealth(defender.getHealth() - damageDealt);
						await sp(attacker.getName() + " charges at  " + defender.getName() + " and slams into them dealing " + String(damageDealt) + " damage.\n");
						this.setLastResult(attacker.getName() + " charged at " + defender.getName() + " and slammed into them dealing " + String(damageDealt) + " damage. Then forced an extra turn.\n");
					}
					attacker.setLastAction("/chaarge!");
				}
			}
			else if (attacker.getClass() == "mage")
			{
				if (attacker.getMana() < MAGE_MAX_MANA) attacker.setMana(attacker.getMana() + MAGE_MANAPERTURN);
				if (attacker.getMana() > MAGE_MAX_MANA) attacker.setMana(MAGE_MAX_MANA);

				//Available actions.
				{
					if (attacker.getMana() < MAGE_MAX_MANA)
					{
						out("" + "/build_energy\t(gain " + (MAGE_MANAGAIN) + " mana, and shield yourself of " + (MAGE_SHIELD_AMOUNT) + " physical or magic damage until your next turn)\n");
						await sl(50);
					}
					out("" + ("/shoot_energy\t(30-80 magic damage)(" + String(MAGE_SHOOTENERGY_MANACOST) + " mana)\n"));
					await sl(50);
					out("" + "/shoot_fireball\t(" + (String(MAGE_FIREBALL_DAMAGE)) + " magic damage, and burns enemy for 2 turns for 30 damage/turn)(" + (String(MAGE_FIREBALL_MANACOST)) + " mana)(reveals you)\n");
					await sl(50);
					await sl(50);
					out("" + "/hunker_down\tincrease dodge chance\n");
					await sl(50);
					out("" + "/stats\tview your stats\n");
					await sl(50);
					out("" + "/battle_log\n");
					await sl(50);
					out("" + "/help\n");
					await sl(50);
					out("" + "\n/unleash_energy\t(" + (String(MAGE_UNLEASHENERGY_DAMAGE) + " magic damage)(") + (String(attacker.getMana())) + "/" + (String(MAGE_UNLEASHENERGY_MANACOST)) + " mana)(cannot be dodged)\n");
					await sl(50);
					if (attacker.getMana() >= MAGE_UNLEASHENERGY_MANACOST)
					{
						await sl(200);
						await sp("You have enough mana to unleash all that energy and KO your opponent.\n");
						await sl(50);
					}
					await sl(200);
					out("" + "\nYou have " + (attacker.getMana()) + " mana.\n");
					await sl(50);
				}

				//Input validation, and non-turn-endning actions for mage.
				while (true)
				{
					await sp("\nWhat would you like to do, " + attacker.getName() + "?\n");
					action = await cin.token();
					if (action == "/stats")
					{
						await attacker.printStats();
					}
					else if (action == "/battle_log")
					{
						out("" + "**Battle log**\n\n");
						for (let i = 1; i < this.getTurn(); i++)	out("" + (this.resultLog[i]) + "\n");
					}
					else if (action == "/help")
					{
						await sp("Available actions:\n");
						await sl(200);
						if (attacker.getMana() >= MAGE_SHOOTENERGY_MANACOST)
						{
							out("" + ("/shoot_energy\t(30-80 magic damage)(" + String(MAGE_SHOOTENERGY_MANACOST) + " mana)\n"));
							await sl(50);
						}
						if (attacker.getMana() >= MAGE_FIREBALL_MANACOST)
						{
							out("" + ("/shoot_fireball\t(" + String(MAGE_FIREBALL_DAMAGE) + " magic damage, and burns enemy for 2 turns for 30 damage / turn)(" + String(MAGE_FIREBALL_MANACOST) + " mana)\n"));
							await sl(50);
						}
						out("" + "/hunker_down\tincrease dodge chance\n");
						await sl(50);
						out("" + "/stats\tview your stats\n");
						await sl(50);
						out("" + "/battle_log\n");
						await sl(50);
						out("" + "/help\n");
						await sl(50);
						out("" + ("\n/unleash_energy\t(" + String(MAGE_UNLEASHENERGY_DAMAGE) + " magic damage)(" + String(attacker.getMana()) + "/" + String(MAGE_FIREBALL_MANACOST) + " mana)(cannot be dodged)\n"));
						await sl(50);

					}
					else if (action == "/build_energy" && attacker.getMana() == MAGE_MAX_MANA)
					{
						await sp("You're already at your maximum mana--you can unleash all of that energy to KO your opponent.\n");
						await sl(200);
					}
					else if ((action == "/shoot_fireball" && attacker.getMana() < MAGE_FIREBALL_MANACOST) || (action == "/shoot_energy" && attacker.getMana() < MAGE_SHOOTENERGY_MANACOST) || (action == "/unleash_energy" && attacker.getMana() < MAGE_UNLEASHENERGY_MANACOST))
					{
						await sp("You don't have enough mana to do that...\n");
						await sl(200);
					}
					else if (action == "/shoot_energy" || action == "/hunker_down" || action == "/shoot_fireball" || action == "/unleash_energy" || action == "/build_energy") break;
					else if (false)
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
					else
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
				}

				//Turn-ending actions for mage.
				if (action == "/shoot_energy")
				{
					attacker.setMana(attacker.getMana() - MAGE_SHOOTENERGY_MANACOST);
					if (dodge == true)
					{
						await sp(attacker.getName() + " shoots a blast of energy at " + defender.getName() + " but it misses.\n");
						if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " shot a blast of energy at " + defender.getName() + " but it missed.\n");
						else this.setLastResult(attacker.getName() + " tried to shoot something at " + defender.getName() + " but it missed.\n");
					}
					else if (crit == true && !dodge)
					{
						damageDealt = ((rand() % (2 * attacker.getMagicDmg())) + 62) - defender.getMagicRes();
						if (defender.getClass() == "tank" && defender.getMagicRes() > 0)
						{
							damageDealt = ((rand() % (2 * attacker.getMagicDmg())) + 62);
							let reflectedDamage = damageDealt - defender.getMagicRes();
							if (reflectedDamage > TANK_MAX_REFLECT) reflectedDamage = TANK_MAX_REFLECT;
							if (reflectedDamage > 0)
							{
								await sp(attacker.getName() + " shoots energy at " + defender.getName() + ", but it reflects off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of magic resistance off " + defender.getName() + ".\n");
								attacker.setHealth(attacker.getHealth() - reflectedDamage);
								defender.setMagicRes(defender.getMagicRes() - reflectedDamage);
								if (defender.getMagicRes() < 0) defender.setMagicRes(0);
								this.setLastResult(attacker.getName() + " shot energy at " + defender.getName() + ", but it reflected off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of magic resistance off " + defender.getName() + ".\n");
							}
							else if (reflectedDamage <= 0)
							{
								await sp(attacker.getName() + " tries to attack " + defender.getName() + " with a sword, but it seems too weak to break through their resistances.\n");
								this.setLastResult(attacker.getName() + " tried to attack " + defender.getName() + " with a sword, but it seems to have been too weak to break through their resistances.\n");
							}
						}
						else
						{
							defender.setHealth(defender.getHealth() - damageDealt);
							await sp(attacker.getName() + " shoots a blast of energy at " + defender.getName() + " and it explodes unexpectedly and deals " + String(damageDealt) + " crit damage.\n");
							this.setLastResult(attacker.getName() + " shot a blase of energy at " + defender.getName() + " and it exploded unexpectedly and dealt " + String(damageDealt) + " crit damage.\n");
						}
					}
					else
					{
						damageDealt = ((rand() % (attacker.getMagicDmg())) + 31) - defender.getMagicRes();
						if (defender.getClass() == "tank" && defender.getMagicRes() > 0)
						{
							damageDealt = ((rand() % (attacker.getMagicDmg())) + 31);
							let reflectedDamage = damageDealt - defender.getMagicRes();
							if (reflectedDamage > TANK_MAX_REFLECT) reflectedDamage = TANK_MAX_REFLECT;
							if (reflectedDamage > 0)
							{
								await sp(attacker.getName() + " shoots energy at " + defender.getName() + ", but it reflects off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of magic resistance off " + defender.getName() + ".\n");
								attacker.setHealth(attacker.getHealth() - reflectedDamage);
								defender.setMagicRes(defender.getMagicRes() - reflectedDamage);
								if (defender.getMagicRes() < 0) defender.setMagicRes(0);
								if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " shot energy at " + defender.getName() + ", but it reflected off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of magic resistance off " + defender.getName() + ".\n");
								else this.setLastResult(attacker.getName() + " shot something at " + defender.getName() + ", but it reflected off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of magic resistance off " + defender.getName() + ".\n");
							}
							else if (reflectedDamage <= 0)
							{
								await sp(attacker.getName() + " shoots energy at " + defender.getName() + ", but it seems too weak too break through their resistances.\n");
								if (attacker.isRevealed() == false) this.setLastResult(attacker.getName() + " tried to shoot something at " + defender.getName() + ", but it seems to have been too weak to break through their resistances.\n");
								else this.setLastResult(attacker.getName() + " shot energy at " + defender.getName() + ", but it seems too weak too break through their resistances.\n");
							}
						}
						else
						{
							defender.setHealth(defender.getHealth() - damageDealt);
							await sp(attacker.getName() + " shoots a blast of energy at " + defender.getName() + " and it deals " + String(damageDealt) + " damage.\n");
							if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " shot a blase of energy at " + defender.getName() + " and it dealt " + String(damageDealt) + " damage.\n");
							else this.setLastResult(attacker.getName() + " shot something at " + defender.getName() + " and it dealt " + String(damageDealt) + " damage.\n");
						}
					}
					attacker.setLastAction("/shoot_energy");
				}
				else if (action == "/build_energy")
				{
					attacker.setMana(attacker.getMana() + MAGE_MANAGAIN);
					if (attacker.getMana() > MAGE_MAX_MANA) attacker.setMana(MAGE_MAX_MANA);
					attacker.setArmor(attacker.getArmor() + MAGE_SHIELD_AMOUNT);
					attacker.setMagicRes(attacker.getMagicRes() + MAGE_SHIELD_AMOUNT);
					attacker.setShielded(true);
					await sp(attacker.getName() + " collects energy from their surroundings, and gains " + String(MAGE_MANAGAIN) + " mana--now has " + String(attacker.getMana()) + " mana.\nThey also gain a " + String(MAGE_SHIELD_AMOUNT) + " damage shield until their next turn.\n");
					this.setLastResult(attacker.getName() + " doesn't seem to have done anything...\n");
					attacker.setLastAction(action);
				}
				else if (action == "/hunker_down")
				{
					attacker.setDodgeChance(attacker.getDodgeChance() + 0.25);
					this.setLastResult(attacker.getName() + " doesn't seem to have done anything...\n");
					attacker.setLastAction("/hunker_down");
				}
				else if (action == "/shoot_fireball")
				{
					attacker.setMana(attacker.getMana() - MAGE_FIREBALL_MANACOST);
					attacker.setRevealed(true);
					if (dodge == true)
					{
						await sp(attacker.getName() + "shoots a fireball at " + defender.getName() + " but misses.\n");
					}
					else
					{
						attacker.setDamageOverTime(30);
						damageDealt = MAGE_FIREBALL_DAMAGE;
						defender.setHealth(defender.getHealth() - damageDealt);
						if (defender.isBurning() == true)
						{
							defender.setTurnsBurned(0);
							await sp(attacker.getName() + " shoots a fireball at " + defender.getName() + " and deals " + String(damageDealt) + " damage, and reapplies burn effect for 2 turns.\n");
							this.setLastResult(attacker.getName() + "shot a fireball at " + defender.getName() + " and dealt " + String(damageDealt) + " damage, and reapplied burn effect for 2 turns.\n");
						}
						else
						{
							defender.setBurn(true);
							await sp(attacker.getName() + " shoots a fireball at " + defender.getName() + " and deals " + String(damageDealt) + " damage, and applies burn effect for 2 turns.\n");
							this.setLastResult(attacker.getName() + "shot a fireball at " + defender.getName() + " and dealt " + String(damageDealt) + " damage, and applied burn effect for 2 turns.\n");
						}
					}
					attacker.setLastAction("/shoot_fireball");
				}
				else if (action == "/unleash_energy")
				{
					attacker.setRevealed(true);
					attacker.setMana(attacker.getMana() - MAGE_UNLEASHENERGY_MANACOST);
					damageDealt = MAGE_UNLEASHENERGY_DAMAGE - defender.getMagicRes();
					defender.setHealth(defender.getHealth() - damageDealt);
					await sp("\n...\n", 100);
					if (defender.getClass() == "tank" && defender.getMagicRes() > 0)
					{
						if (defender.getHealth() <= 0) await sp(attacker.getName() + " unleashes all of their built up energy, dealing a devastating " + String(MAGE_UNLEASHENERGY_DAMAGE) + " magic damage to " + defender.getName() + " and KO's them.\n");
						else
						{
							await sp(attacker.getName() + " unleashes all of their built up energy, dealing a devastating " + String(damageDealt) + " magic damage to " + defender.getName() + ", and destroying all of their magic resistance.\n");
							defender.setMagicRes(0);
							this.setLastResult(attacker.getName() + " unleashed all of their built up energy, dealing a devastating " + String(damageDealt) + " magic damage to " + defender.getName() + ", and destroying all of their magic resistance.\n");
						}
					}
					else
					{
						if (defender.getHealth() <= 0) await sp(attacker.getName() + " unleashes all of their built up energy, dealing a devastating " + String(MAGE_UNLEASHENERGY_DAMAGE) + " magic damage to " + defender.getName() + " and KO's them.\n");
						else
						{
							await sp(attacker.getName() + " unleashes all of their built up energy, dealing a devastating " + String(MAGE_UNLEASHENERGY_DAMAGE) + " magic damage to " + defender.getName() + ".\n");
							this.setLastResult(attacker.getName() + " unleashed all of their built up energy, dealing a devastating " + String(MAGE_UNLEASHENERGY_DAMAGE) + " magic damage to " + defender.getName() + ".\n");
						}
					}
				}
			}
			else if (attacker.getClass() == "rogue")
			{
				//Available actions.
				{
					out("" + "/dagger_stab\t(30-70 physical damage)\n");
					await sl(50);
					out("" + "/hunker_down\tincrease dodge chance\n");
					await sl(50);
					out("" + "/stats\tview your stats\n");
					await sl(50);
					out("" + "/battle_log\n");
					await sl(50);
					out("" + "/help\n");
					await sl(50);
				}

				//Input validation, and non-turn-endning actions for rogue.
				while (true)
				{
					await sp("\nWhat would you like to do, " + attacker.getName() + "?\n");
					action = await cin.token();
					if (action == "/stats")
					{
						await attacker.printStats();
					}
					else if (action == "/battle_log")
					{
						out("" + "**Battle log**\n\n");
						for (let i = 1; i < this.getTurn(); i++)
						{
							out("" + (this.resultLog[i]) + "\n");
						}
					}
					else if (action == "/help")
					{
						await sp("Available actions:\n\n");
						await sl(200);
						out("" + "/dagger_stab\t(30-70 physical damage)\n/hunker_down\n/stats\n/battle_log\n");
					}
					else if (action == "/dagger_stab" || action == "/hunker_down") break;
					else if (false)
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
					else
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
				}

				//Turn-ending actions for rogue.
				if (action == "/dagger_stab")
				{
					if (dodge == true)
					{
						await sp(attacker.getName() + " tries to stab " + defender.getName() + " with a dagger, but misses.\n");
						if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " tried to stab " + defender.getName() + " with a dagger but missed.\n");
						else this.setLastResult(attacker.getName() + " tried to attack " + defender.getName() + " with something sharp but missed.\n");
					}
					else if (crit == true && !dodge)
					{
						damageDealt = ((rand() % (2 * attacker.getPhysicalDmg())) + 50) - defender.getArmor();
						if (defender.getClass() == "tank" && defender.getArmor() > 0)
						{
							damageDealt = ((rand() % (2 * attacker.getPhysicalDmg())) + 50);
							let reflectedDamage = damageDealt - defender.getArmor();
							if (reflectedDamage > TANK_MAX_REFLECT) reflectedDamage = TANK_MAX_REFLECT;
							if (reflectedDamage > 0)
							{
								await sp(attacker.getName() + " tries to stab " + defender.getName() + " with a dagger, but it reflects off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
								attacker.setHealth(attacker.getHealth() - reflectedDamage);
								defender.setArmor(defender.getArmor() - reflectedDamage);
								if (defender.getArmor() < 0) defender.setArmor(0);
								this.setLastResult(attacker.getName() + " tried to stab " + defender.getName() + " with a dagger, but it reflected off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
							}
							else if (reflectedDamage <= 0)
							{
								await sp(attacker.getName() + " tries to stab " + defender.getName() + " with a dagger, but it seems too weak to break through their resistances.\n");
								this.setLastResult(attacker.getName() + " tried to stab " + defender.getName() + " with a dagger, but it seems to have been too weak to break through their resistances.\n");
							}
						}
						else
						{
							defender.setHealth(defender.getHealth() - damageDealt);
							if (attacker.getDamageOverTime() == 0) await sp(attacker.getName() + " stabs " + defender.getName() + " with a sharp dagger and crits for " + String(damageDealt) + " damage, and applies poison.\n");
							else await sp(attacker.getName() + " stabs " + defender.getName() + " with a sharp dagger and crits for " + String(damageDealt) + " damage, and increases poison by 10 damage/turn.\n");
							if (attacker.getDamageOverTime() == 0) this.setLastResult(attacker.getName() + " stabbed " + defender.getName() + " with a sharp dagger and crit for " + String(damageDealt) + " damage, and applied poison.\n");
							else this.setLastResult(attacker.getName() + " stabbed " + defender.getName() + " with a sharp dagger and crit for " + String(damageDealt) + " damage, and increased poison damage by 10 damage/turn.\n");
							defender.setPoison(true);
							attacker.setDamageOverTime(attacker.getDamageOverTime() + 10);
							attacker.setRevealed(true);
						}
					}
					else
					{
						damageDealt = ((rand() % (attacker.getPhysicalDmg())) + 25) - defender.getArmor();
						if (defender.getClass() == "tank" && defender.getArmor() > 0)
						{
							damageDealt = ((rand() % (attacker.getPhysicalDmg())) + 25);
							let reflectedDamage = damageDealt - defender.getArmor();
							if (reflectedDamage > TANK_MAX_REFLECT) reflectedDamage = TANK_MAX_REFLECT;
							if (reflectedDamage > 0)
							{
								await sp(attacker.getName() + " tries to stab " + defender.getName() + " with a dagger, but it reflects off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
								attacker.setHealth(attacker.getHealth() - reflectedDamage);
								defender.setArmor(defender.getArmor() - reflectedDamage);
								if (defender.getArmor() < 0) defender.setArmor(0);
								this.setLastResult(attacker.getName() + " tried to stab " + defender.getName() + " with a dagger, but it reflected off them, reflecting " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
							}
							else if (reflectedDamage <= 0)
							{
								await sp(attacker.getName() + " tries to stab " + defender.getName() + " with a dagger, but it seems too weak to break through their resistances.\n");
								this.setLastResult(attacker.getName() + " tried to stab " + defender.getName() + " with a dagger, but it seems to have been too weak to break through their resistances.\n");
							}
						}
						else
						{
							defender.setHealth(defender.getHealth() - damageDealt);
							await sp(attacker.getName() + " stabs " + defender.getName() + " for " + String(damageDealt) + " damage.\n");
							if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " stabbed " + defender.getName() + " for " + String(damageDealt) + " damage.\n");
							else this.setLastResult(attacker.getName() + " attacked " + defender.getName() + " with something sharp and dealt " + String(damageDealt) + " damage.\n");
						}
					}
					attacker.setLastAction("/dagger_stab");
				}
				else if (action == "/hunker_down")
				{
					attacker.setDodgeChance(attacker.getDodgeChance() + 0.25);
					this.setLastResult(attacker.getName() + " doesn't seem to have done anything...\n");
					attacker.setLastAction("/hunker_down");
				}
			}
			else if (attacker.getClass() == "tank")
			{
				let removedAnyRes = false, removedArmor = false, removedMagicRes = false;
				if (attacker.getHealth() > TANK_THROWROCK_HPCOST && attacker.getArmor() == 0 && attacker.getMagicRes() == 0) attacker.allowThrowRock(true);
				else attacker.allowThrowRock(false);
				if (attacker.getHealth() <= (TANK_MAX_HP * 0.5) && (attacker.getArmor() < TANK_ARMOR || attacker.getMagicRes() < TANK_MAGICRES) && attacker.getHealth() > TANK_REGENRES_HPCOST && attacker.didRegenRes() == false) attacker.allowRegenRes(true);
				else attacker.allowRegenRes(false);
				//Available actions.
				{
					out("" + "/do_nothing\n");
					await sl(50);
					if (attacker.canRegenRes() == true)
					{
						out("" + "/regen_res\trebuild all of your armor and magic resist by paying " + (TANK_REGENRES_HPCOST) + " HP (once only per battle).\n");
						await sl(50);
					}
					if (attacker.getArmor() == 0)
					{
						out("" + "/bodyslam\trun at your opponent and deal " + (TANK_BODYSLAM_DAMAGE) + " physical damage to your opponent.\n");
						await sl(50);
					}
					if (attacker.canThrowRock() == true)
					{
						out("" + "/throw_rock\tpay " + (TANK_THROWROCK_HPCOST) + " HP to deal " + (TANK_THROWROCK_DAMAGE) + " true damage. (Cannot be dodged).\n");
						await sl(50);
					}
					if (attacker.getArmor() > 0)
					{
						out("" + "/destroy_armor\tdestroy all your armor to enable /bodyslam attack, and to gain " + (TANK_RESBREAK_HEAL) + " HP.\n");
						await sl(50);
					}
					if (attacker.getMagicRes() > 0)
					{
						out("" + "/destroy_magicres\tdestroy all your magic resistance to gain " + (TANK_RESBREAK_HEAL) + " HP.\n");
						await sl(50);
					}
					out("" + "/stats\tview your stats\n");
					await sl(50);
					out("" + "/battle_log\n");
					await sl(50);
					out("" + "/help\n");
					await sl(50);
				}


				//Input validation, and non-turn-endning actions for tank.
				while (true)
				{
					await sp("\nWhat would you like to do, " + attacker.getName() + "?\n");
					action = await cin.token();
					if (action == "/stats")
					{
						await attacker.printStats();
					}
					else if (action == "/battle_log")
					{
						out("" + "**Battle log**\n\n");
						for (let i = 1; i < this.getTurn(); i++)
						{
							out("" + (this.resultLog[i]) + "\n");
						}
					}
					else if ((action == "/destroy_armor" || action == "/destroy_magicres") && removedAnyRes == false)
					{
						if (action == "/destroy_armor")
						{
							if (attacker.getArmor() <= 0)
							{
								await sp("You have no armor left to destroy.\n");
								await sl(200);
							}
							else
							{
								removedAnyRes = true;
								attacker.setArmor(0);
								attacker.setHealth(attacker.getHealth() + TANK_RESBREAK_HEAL);
								if (attacker.getHealth() > TANK_MAX_HP) attacker.setHealth(TANK_MAX_HP);
								await sp("You've destroyed your armor and gained " + String(TANK_RESBREAK_HEAL) + " HP. You now have " + String(attacker.getHealth()) + " HP.\n");
								await sl(200);
								out("" + "You can now use /bodyslam to deal 60 true damage to your opponent. (Can be dodged).\n");
								await sl(100);
								if (attacker.getMagicRes() == 0 && attacker.getHealth() > TANK_THROWROCK_HPCOST)
								{
									out("" + "You can now use /throw_rock to pay " + (TANK_THROWROCK_HPCOST) + " HP and deal " + (TANK_THROWROCK_DAMAGE) + " true damage to your opponent.\n");
									attacker.allowThrowRock(true);
								}
								await sl(100);
							}
						}
						if (action == "/destroy_magicres")
						{
							if (attacker.getMagicRes() == 0)
							{
								await sp("You have no magic resistance left to destroy.\n");
							}
							else
							{
								removedAnyRes = true;
								attacker.setMagicRes(0);
								attacker.setHealth(attacker.getHealth() + TANK_RESBREAK_HEAL);
								if (attacker.getHealth() > TANK_MAX_HP) attacker.setHealth(TANK_MAX_HP);
								await sp("You've destroyed your magic resistance and gained " + String(TANK_RESBREAK_HEAL) + " HP. You now have " + String(attacker.getHealth()) + " HP.\n");
								await sl(100);
								if (attacker.getArmor() == 0 && attacker.getHealth() > TANK_THROWROCK_HPCOST)
								{
									out("" + "You can now use /throw_rock to pay " + (TANK_THROWROCK_HPCOST) + " HP and deal " + (TANK_THROWROCK_DAMAGE) + " true damage to your opponent.\n");
									attacker.allowThrowRock(true);
								}
								await sl(100);
							}
						}
					}
					else if ((action == "/destroy_armor" || action == "/destroy_magicres") && removedAnyRes == true)
					{
						await sp("You can only destroy one type of your resistances per turn.\n");
						await sl(200);
					}
					else if (action == "/bodyslam" && attacker.getArmor() != 0)
					{
						await sp("You must first lose all your armor to do that--you're too heavy.\nYou currently have " + String(attacker.getArmor()) + " armor.\n");
						await sl(200);
					}
					else if (action == "/regen_res" && attacker.canRegenRes() == false)
					{
						if (attacker.getArmor() == TANK_ARMOR && attacker.getMagicRes() == TANK_MAGICRES)
						{
							await sp("Your resistances are already at their maximum.\n");
							await sl(200);
						}
						else if (attacker.getHealth() <= TANK_REGENRES_HPCOST)
						{
							await sp("There's not a piece of rock on your body that you'd be able to survive without.\n");
							await sl(200);
						}
						else if (attacker.getHealth() > TANK_MAX_HP * 0.5)
						{
							await sp("You must be below 50% HP to do that. Your max HP is " + String(TANK_MAX_HP) + " and your current HP is " + String(attacker.getHealth()) + ".\n");
							await sl(200);
						}
						else if (attacker.didRegenRes() == true)
						{
							await sp("You can only regen your resistances once per battle.\n");
							await sl(200);
						}
					}
					else if (action == "/throw_rock" && attacker.canThrowRock() == false)
					{
						if (attacker.getArmor() != 0 || attacker.getMagicRes() != 0)
						{
							await sp("You must first destroy all your resistances in order to do that.\nYour currently have " + String(attacker.getArmor()) + " armor and " + String(attacker.getMagicRes()) + " magic resistance.\n");
							await sl(200);
						}
						else if (attacker.getHealth() < TANK_THROWROCK_HPCOST)
						{
							await sp("You don't have enough HP to do that...\n");
							await sl(200);
						}
					}
					else if (action == "/throw_rock" && attacker.getHealth() < TANK_THROWROCK_HPCOST)
					{
						attacker.allowThrowRock(false);
						await sp("You don't have enough HP to do that.\n");
						await sl(200);
					}
					else if (action == "/help")
					{
						await sp("Available actions:\n\n");
						await sl(200);
						out("" + "/do_nothing\n");
						await sl(50);
						if (attacker.getArmor() == 0)
						{
							out("" + "/bodyslam\t" + "(" + (TANK_BODYSLAM_DAMAGE) + " physical damage).\n");
							await sl(50);
						}
						if (attacker.canRegenRes() == true)
						{
							out("" + "/regen_res\n\t (pay " + (TANK_REGENRES_HPCOST) + " HP to rebuild your resistances, once per battle).\n");
							await sl(50);
						}
						if (attacker.canThrowRock() == true)
						{
							out("" + "/throw_rock\n\t (pay " + (TANK_THROWROCK_HPCOST) + " HP to deal " + (TANK_THROWROCK_DAMAGE) + " true damage).\n");
							await sl(50);
						}
						if (attacker.getArmor() > 0 && removedAnyRes == false)
						{
							out("" + "/destroy_armor\n");
							await sl(50);
						}
						if (attacker.getMagicRes() > 0 && removedAnyRes == false)
						{
							out("" + "/destroy_magicres\n");
							await sl(50);
						}
						out("" + "/stats\n");
						await sl(50);
						out("" + "/battle_log\n");
						await sl(50);
					}
					else if (action == "/regen_res" || action == "/do_nothing" || action == "/bodyslam" || action == "/throw_rock") break;
					else if (false)
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
					else
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
				}

				//Turn-ending actions for tank.
				if (action == "/do_nothing")
				{
					await sp(attacker.getName() + " naps like the rock he is.\n");
					attacker.setLastAction("/do_nothing");
					this.setLastResult(attacker.getName() + " doesn't seem to have done anything...\n");
				}
				else if (action == "/regen_res")
				{
					attacker.setdidRegenRes(true);
					attacker.setArmor(TANK_ARMOR);
					attacker.setMagicRes(TANK_MAGICRES);
					attacker.setHealth(attacker.getHealth() - TANK_REGENRES_HPCOST);
					await sp(attacker.getName() + " rebuilds all of his resistances, but pays " + String(TANK_REGENRES_HPCOST)+ " HP to do it-- now has " + String(attacker.getHealth()) + " HP.\n");
					this.setLastResult(attacker.getName() + " doesn't seem to have done anything.\n");
					attacker.setLastAction("/regen_res");
				}
				else if (action == "/bodyslam")
				{
					damageDealt = TANK_BODYSLAM_DAMAGE - defender.getArmor();
					if (dodge == true)
					{
						await sp(attacker.getName() + " runs at " + defender.getName() + " trying to bodyslam into them but misses.\n");
						this.setLastResult(attacker.getName() + " ran at " + defender.getName() + " and tried to bodyslam into them but missed.\n");
					}
					else
					{
						defender.setHealth(defender.getHealth() - damageDealt);
						await sp(attacker.getName() + " bodyslams into " + defender.getName() + " dealing " + String(damageDealt) + " physical damage.\n");
						this.setLastResult(attacker.getName() + " bodyslammed into " + defender.getName() + " and dealt " + String(damageDealt) + " physical damage.\n");
					}
					attacker.setLastAction(action);
				}
				else if (action == "/throw_rock")
				{
					defender.setHealth(defender.getHealth() - TANK_THROWROCK_DAMAGE);
					attacker.setHealth(attacker.getHealth() - TANK_THROWROCK_HPCOST);
					await sp(attacker.getName() + " breaks off a piece of rock off their body and throws it at " + defender.getName() + " dealing " + String(TANK_THROWROCK_DAMAGE) + " true damage.\n");
					this.setLastResult(attacker.getName() + " broke off a piece of rock off their body and threw it at " + defender.getName() + " dealing " + String(TANK_THROWROCK_DAMAGE) + " true damage.\n");
					attacker.setLastAction("/throw_rock");
				}
				
			}
			else if (attacker.getClass() == "psychic")
			{
				let usedReveal_Enemy = false;

				//Available actions.
				{
					
					if (attacker.getHandgunAmmo() > 0)
					{
						out("" + ("/fire_handgun\t(30-70 psysical damage)\nHandhun ammo remaining: " + String(attacker.getHandgunAmmo()) + "\n"));
						await sl(50);
					}
					out("" + "/mind_invasion\t(15-50 magic damage)\n");
					await sl(50);
					if (defender.getMagicRes() > 0)
					{
						out("" + "/break_magicres\t(breaks 10 magic resistance from your opponent).\n");
						await sl(50);
					}
					out("" + "/hunker_down\tincrease dodge chance\n");
					await sl(50);
					out("" + "/stats\tview your stats\n");
					await sl(50);
					out("" + "/battle_log\n");
					await sl(50);
					out("" + "/help\n");
					await sl(50);
					out("" + "/reveal_enemy\t*use psychic powers to access your opponent's mind for 5s to get\ninformation to aid your tactical decisions.*\n");
				}

				//Input validation, and non-turn-endning actions for psychic.
				while (true)
				{
					await sp("\nWhat would you like to do, " + attacker.getName() + "?\n");
					action = await cin.token();

					if (action == "/stats")
					{
						await attacker.printStats();
					}
					else if (action == "/battle_log")
					{
						out("" + "**Battle log**\n\n");
						for (let i = 1; i < this.getTurn(); i++)
						{
							out("" + (this.resultLog[i]) + "\n");
						}
					}
					else if (action == "/help")
					{
						await sp("Available actions:\n\n");
						await sl(200);
						if (attacker.getHandgunAmmo() > 0) out("" + "/fire_handgun\t(30-70 psysical damage)\nHandhun ammo remaining: " + (String(attacker.getHandgunAmmo())) + "\n");
						out("" + "/mind_invasion\t(15-50 magic damage)\n");
						if (defender.getMagicRes() > 0) out("" + "/break_magicres\tbreak 10 of your opponent's magic resistance.\n");
						out("" + "/hunker_down\n/stats\n/battle_log\n");
						if (usedReveal_Enemy == false) out("" + "\n/reveal_enemy\n");
					}
					else if (action == "/fire_handgun" && attacker.getHandgunAmmo() <= 0)
					{
						await sp("You're out of ammor.\n");
					}
					else if (action == "/reveal_enemy" && usedReveal_Enemy == false)
					{
						usedReveal_Enemy = true;
						await sl(500);
						cls();
						await sp("Acessing enemy's mind...\n", 300);
						await sp("...\n", 450);
						out("" + (defender.getName()) + "'s stats and last move:\n");
						await sl(500);
						await defender.printStats();
						await sl(500);
						await sp(defender.getName() + "'s last action: " + defender.getLastAction() + "\n");
						await sl(5000);
						cls();
						await sl(500);
						await sp("Turn " + String(this.getTurn()) + " - Welcome back to reality, " + attacker.getName() + ". HP: " + String(attacker.getHealth()) + "\n\n");
						await sl(1000);
						await sp("Available actions:\n/fire_handgun\t(30-70 psysical damage)\nHandhun ammo remaining: " + String(attacker.getHandgunAmmo()) + "\n/mind_invasion\t(15-50 magic damage)\n/hunker_down\n/stats\n/battle_log\n", 10);
					}
					else if (action == "/reveal_enemy" && usedReveal_Enemy == true)
					{
						await sp("Psychic powers too used up to do that again...");
						await sl(1000);
					}
					else if (action == "/break_magicres" && (defender.getMagicRes() == 0))
					{
						await sp(defender.getName() + "'s magic resistance is already completely destroyed--you deal true damage.\n");
					}
					else if (action == "/fire_handgun" || action == "/mind_invasion" || action == "/hunker_down" || action == "/break_magicres") break;
					else if (false)
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
					else
					{
						await cin.ignoreLine();
						out("" + "Please choose a valid action for your hero.\n");
						await sl(500);
					}
				}

				//Turn-ending actions for psychic.
				if (action == "/mind_invasion")
				{
					attacker.setRevealed(true);
					if (defender.getClass() == "tank" && defender.getMagicRes() >= 25)
					{
						await sp("Mind invasion is currently ineffective against tanks...\n");
						await sl(1000);
						await sp("You should try and break their magic resistance next time.\n");
						await sl(1000);
					}
					if (dodge == true)
					{
						await sp(attacker.getName() + " tries to invade " + defender.getName() + "'s mind but fails.\n");
						this.setLastResult(attacker.getName() + " tried to invade " + defender.getName() + "'s mind but failed.\n");
					}
					else if (crit == true && !dodge)
					{
						damageDealt = ((rand() % (2 * attacker.getMagicDmg())) + 50) - defender.getMagicRes();
						if (damageDealt < 0) damageDealt = 0;
						defender.setHealth(defender.getHealth() - damageDealt);
						await sp(attacker.getName() + " invades " + defender.getName() + "'s mind and causes severe nerve damage dealing " + String(damageDealt) + " crit damage.\n");
						this.setLastResult(attacker.getName() + " invaded " + defender.getName() + "'s mind and caused severse nerve damage, dealing " + String(damageDealt) + " crit damage.\n");
					}
					else
					{
						damageDealt = ((rand() % (attacker.getMagicDmg())) + 25) - defender.getMagicRes();
						if (damageDealt < 0) damageDealt = 0;
						defender.setHealth(defender.getHealth() - damageDealt);
						await sp(attacker.getName() + " invades " + defender.getName() + "'s mind and deals " + String(damageDealt) + " damage.\n");
						this.setLastResult(attacker.getName() + " invaded " + defender.getName() + "'s mind and dealt " + String(damageDealt) + " damage.\n");
					}
					attacker.setLastAction("/mind_invasion");
				}
				else if (action == "/fire_handgun")
				{
					if (dodge == true)
					{
						await sp(attacker.getName() + " fires his handgun at " + defender.getName() + " but misses.\n");
						if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " fired his handgun at " + defender.getName() + " but missed.\n");
						else this.setLastResult(attacker.getName() + " tried to shoot something at " + defender.getName() + " but it missed.\n");
					}
					else if (crit == true && !dodge)
					{
						damageDealt = ((rand() % (2 * attacker.getPhysicalDmg())) + 80) - defender.getArmor();
						if (defender.getClass() == "tank" && defender.getArmor() > 0)
						{
							damageDealt = ((rand() % (2 * attacker.getPhysicalDmg())) + 80);
							let reflectedDamage = damageDealt - defender.getArmor();
							if (reflectedDamage > 0)
							{
								await sp(attacker.getName() + " shoots " + defender.getName() + " with a handgun, but it reflects back dealing " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
								attacker.setHealth(attacker.getHealth() - reflectedDamage);
								defender.setArmor(defender.getArmor() - reflectedDamage);
								if (defender.getArmor() < 0) defender.setArmor(0);
								this.setLastResult(attacker.getName() + " shot " + defender.getName() + " with a handgun, but it reflected back dealing " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
							}
							else if (reflectedDamage <= 0)
							{
								await sp(attacker.getName() + " shoots " + defender.getName() + " with a handgun, but it seems too weak to break through their resistances.\n");
								this.setLastResult(attacker.getName() + " shot " + defender.getName() + " with a handgun, but it seems to have been too weak to break through their resistances.\n");
							}
						}
						else
						{
							attacker.setRevealed(true);
							defender.setHealth(defender.getHealth() - damageDealt);
							await sp(attacker.getName() + " fires his handgun at " + defender.getName() + " and land a critical strike for " + String(damageDealt) + " damage.\n");
							this.setLastResult(attacker.getName() + " fired his handgun at " + defender.getName() + " and landed a critical strike for " + String(damageDealt) + " damage.\n"); 
						}
					}
					else
					{
						damageDealt = ((rand() % (attacker.getPhysicalDmg())) + 40) - defender.getArmor();
						if (defender.getClass() == "tank" && defender.getArmor() > 0)
						{
							damageDealt = ((rand() % (attacker.getPhysicalDmg())) + 40);
							let reflectedDamage = damageDealt - defender.getArmor();
							if (reflectedDamage > 0)
							{
								await sp(attacker.getName() + " shoots " + defender.getName() + " with a handgun, but it reflects back dealing " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
								attacker.setHealth(attacker.getHealth() - reflectedDamage);
								defender.setArmor(defender.getArmor() - reflectedDamage);
								if (defender.getArmor() < 0) defender.setArmor(0);
								if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " shot " + defender.getName() + " with a handgun, but it reflected back dealing " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
								else this.setLastResult(attacker.getName() + " shot " + defender.getName() + " with a something, but it reflected back dealing " + String(reflectedDamage) + " damage, and\nshredding the same amount of armor off " + defender.getName() + ".\n");
							}
							else if (reflectedDamage <= 0)
							{
								await sp(attacker.getName() + " shoots " + defender.getName() + " with a handgun, but it seems too weak to break through their resistances.\n");
								this.setLastResult(attacker.getName() + " shot " + defender.getName() + " with a handgun, but it seems to have been too weak to break through their resistances.\n");
							}
						}
						else
						{
							defender.setHealth(defender.getHealth() - damageDealt);
							await sp(attacker.getName() + " fires his handgun at " + defender.getName() + " and lands a bullet for " + String(damageDealt) + " damage.\n");
							if (attacker.isRevealed() == true) this.setLastResult(attacker.getName() + " fired his handgun at " + defender.getName() + " and landed a bullet for " + String(damageDealt) + " damage.\n");
							else this.setLastResult(attacker.getName() + " shot something at " + defender.getName() + " and it dealt " + String(damageDealt) + " damage.\n");
						}
					}
					if (attacker.getHandgunAmmo() != 0) attacker.setHandgunAmmo(attacker.getHandgunAmmo() - 1);
					attacker.setLastAction("/fire_handgun");
				}
				else if (action == "/hunker_down")
				{
					attacker.setDodgeChance(attacker.getDodgeChance() + 0.25);
					this.setLastResult(attacker.getName() + " doesn't seem to have done anything...\n");
					attacker.setLastAction("/hunker_down");
				}
				else if (action == "/break_magicres")
				{
					defender.setMagicRes(defender.getMagicRes() - 10);
					if (defender.getMagicRes() < 0) defender.setMagicRes(0);
					await sp(attacker.getName() + " uses his psychic powers to telepathically destroy 10 of " + defender.getName() + "'s magic resistance.\n");
					this.setLastResult(attacker.getName() + " doesn't seem to have done anything...\n");
				}
			}

			//Resetting temporarily-changed stats.
			if (defender.getLastAction() == "/hunker_down") defender.setDodgeChance(defender.getDodgeChance() - 0.25);
			if (attacker.getTurnsBurned() == 2)
			{
				attacker.setBurn(false);
				defender.setDamageOverTime(0);
				await sp(defender.getName() + "'s burn effect finally wears off...\n");
				await sl(700);
				attacker.setTurnsBurned(0);
			}
			if (defender.isShielded() == true)
			{
				defender.setArmor(defender.getArmor() - MAGE_SHIELD_AMOUNT);
				defender.setMagicRes(defender.getMagicRes() - MAGE_SHIELD_AMOUNT);
				if (defender.getArmor() < 0) defender.setArmor(0);
				if (defender.getMagicRes() < 0) defender.setMagicRes(0);
			}

			//Setting other hero's HP to zero--marks end of battle.
			if (defender.getHealth() < 0) defender.setHealth(0);
			if (attacker.getHealth() < 0) attacker.setHealth(0);
		}
		
	}
		async run(hero1: Hero, hero2: Hero) {
			while ((hero1.getHealth() > 0) && (hero2.getHealth() > 0)) {
				if (this.getTurn() > 1) await sp("Last turn's results: " + this.resultLog[this.getTurn() - 1] + "\n\n");
				await sl(500);

				if (hero1.isTurn() == true) await this.takeTurn(hero1, hero2);
				else if (hero2.isTurn() == true) await this.takeTurn(hero2, hero1);

				this.resultLog.push("Turn " + String(this.getTurn()) + ": " + this.getLastResult());
				this.setTurn(this.getTurn() + 1);
				await WaitEnter("Enter anything to end your turn.\n");
				cls();
			}

			if (hero1.getHealth() == 0) {
				out("" + hero1.getName() + " has died and " + hero2.getName() + " is victorious.\n");
			} else if (hero2.getHealth() == 0) {
				out("" + hero2.getName() + " has died and " + hero1.getName() + " is victorious.\n");
			}
		}
	}

	async function playIntro() {
	
		await sp("\n\nWelcome to CMD Hero Fights, this is a 1v1 game with classes.\n");
		await sl(300);
		await sp("You will take turns making tactical desicions in order to deffeat your opponent.\nFirst hero to knock the other down to 0 HP wins.\n");
		await sp("...\n", 700);
		await sp("You have 5 classes to choose from, here's a quick overview:\n\n");
		await sl(1200);
		out("" + "Warrior: physically aggressive heros who prefer attacking, but have decent defensive stats.\n");
		await sl(1200);
		out("" + "Mage: spellcasters with magic powers and burning spell effects, but very immobile.\n");
		await sl(1200);
		out("" + "Rouge: rule-breakers who deal massive amounts of physical damage and crit--very low defensive stats.\n");
		await sl(1200);
		out("" + "Tank: rock creatures who move extreamely slow, but have reflexive surfaces that resist and reflect all kinds of damage.\n");
		await sl(1200);
		out("" + "Psychic: supernatural beings who possess psychic powers and can fortell the future...\n");
		await sl(1200);
		await sp("\nFor the intended tactical gameplay experience, players should not see their opponent's classes during creation, nor \ninform each other of them.\n\n");
		await sl(1200);
		await sp("Enter anything when you're ready to start.\n");
		await WaitEnter("");
	}
	async function shuffleFirstTurn(hero1: Hero, hero2: Hero): Promise<string> {
	
		srand(time());
		const endLoop = (rand() % 2) + 30;
		for (let i = rand() % 2; i <= endLoop; i++)
		{
			if (i % 2 == 0)
			{
				out("" + (hero1.getName()));
				if (i == endLoop)
				{
					hero1.takeTurn(true);
					hero2.takeTurn(false);
					return "";
				}
				if (!p.skipShuffleFlicker) await sl(30 - (i * 4));
				cls();
			}
			else
			{
				out("" + (hero2.getName()));
				if (i == endLoop)
				{
					hero2.takeTurn(true);
					hero1.takeTurn(false);
					return "";
				}
				if (!p.skipShuffleFlicker) await sl(30 - (i * 4));
				cls();
			}
		}
		return "";
	}
	async function WaitEnter(text: string)
	{
		let temp: string;
		out("" + (text));
		temp = await cin.token();
		await cin.ignoreLine();
	}

	async function main() {
	let playAgain = true; //Used at the end to loop the program after asking the user.
	while (playAgain == true)
	{
		let player1Name: string, player2Name: string, player1Class: string, player2Class: string; //players' names and classes to pass to <class>Hero and <class>Battle.
		cls();
		await sp("Welcome to CMD Hero Fights. Play intro? (Y/N): ");
		
		//Determine whether to play intro or not.
		let QplayIntro: string;
		QplayIntro = await cin.token();
		while (true)
		{
			if (QplayIntro == "Y" || QplayIntro == "y" || QplayIntro == "yes" || QplayIntro == "Yes")
			{
				await playIntro();
				break;
			}
			else if (QplayIntro == "N" || QplayIntro == "n" || QplayIntro == "no" || QplayIntro == "No") break;
			else
			{
				await cin.ignoreLine();
				out("" + "Please enter yes or no. (Y/N): ");
				QplayIntro = await cin.token();
			}
		}

		//Player 1 creation.
		await sp("Please, player 2 now look away, and player 1 prepare to create your hero.\n");
		await sl(2500);
		cls();
		await sl(1000);
		await sp("Now, player 1, name your hero!\n");
		player1Name = await cin.token();
		while (true)
		{
			if (false)
			{
				await cin.ignoreLine();
				out("" + "Please enter a valid hero name.\n");
				player1Name = await cin.token();
			}
			else
				break;
		}
		await sp(player1Name + " has been created. Now choose a suitable class!\n\n");
		out("" + "(1) Warrior\n(2) Mage\n(3) Rogue\n(4) Tank\n(5) Psychic\n(6) Random\n");
		player1Class = await cin.token();
		while (true)
		{
			if (false || (player1Class != "1" && player1Class != "(1)" && player1Class != "Warrior" && player1Class != "warrior"
				&& player1Class != "2" && player1Class != "(2)" && player1Class != "Mage" && player1Class != "mage" &&
				player1Class != "3" && player1Class != "(3)" && player1Class != "Rogue" && player1Class != "rogue" &&
				player1Class != "4" && player1Class != "(4)" && player1Class != "Tank" && player1Class != "tank"
				&& player1Class != "5" && player1Class != "(5)" && player1Class != "Psychic" && player1Class != "psychic"
				&& player1Class != "6" && player1Class != "(6)" && player1Class != "Random" && player1Class != "random"))
			{
				await cin.ignoreLine();
				out("" + "Please choose a valid class.\n");
				player1Class = await cin.token();
			}
			else
				break;
		}
		const Player1 = new Hero(player1Name, player1Class);
		await sp(Player1.getName() + " is now a " + Player1.getClass() + ".\n");
		await sl(1000);
		await sp(Player1.getName() + "'s stats:\n");
		await Player1.printStats();
		out("" + "\n");
		await sl(1000);

		//Player 2 creation.
		await WaitEnter("Now, player 1 please look away, and player 2, prepare to create your hero.\nEnter anything when you're ready.\n");
		cls();
		await sl(1000);
		await sp("Now, player 2, name your hero!\n");
		player2Name = await cin.getline();
		while (true)
		{
			if (false)
			{
				await cin.ignoreLine();
				out("" + "Please enter a valid hero name.\n");
				player2Name = await cin.token();
			}
			else
				break;
		}
		await sp(player2Name + " has been created. Now choose a suitable class!\n\n");
		out("" + "(1) Warrior\n(2) Mage\n(3) Rogue\n(4) Tank\n(5) Psychic\n(6) Random\n");
		player2Class = await cin.getline();
		while (true)
		{
			if (false || (player2Class != "1" && player2Class != "(1)" && player2Class != "Warrior" && player2Class != "warrior"
				&& player2Class != "2" && player2Class != "(2)" && player2Class != "Mage" && player2Class != "mage" &&
				player2Class != "3" && player2Class != "(3)" && player2Class != "Rogue" && player2Class != "rogue" &&
				player2Class != "4" && player2Class != "(4)" && player2Class != "Tank" && player2Class != "tank"
				&& player2Class != "5" && player2Class != "(5)" && player2Class != "Psychic" && player2Class != "psychic"
				&& player2Class != "6" && player2Class != "(6)" && player2Class != "Random" && player2Class != "random"))
			{
				await cin.ignoreLine();
				out("" + "Please choose a valid class.\n");
				player2Class = await cin.token();
			}
			else
				break;
		}
		const Player2 = new Hero(player2Name, player2Class);
		await sp(Player2.getName() + " is now a " + Player2.getClass() + ".\n");
		await sl(1000);
		await sp(Player2.getName() + "'s stats:\n");
		await Player2.printStats();
		out("" + "\n");
		await sl(1000);

		//Battle start.
		await WaitEnter("Now gather up, and enter anything when both heros are ready for battle.\n");
		await sl(500);
		await sp("The hero that will go first is now going to be chosen randomly:\n");
		await sl(1500);
		cls();
		await sp((await shuffleFirstTurn(Player1, Player2)) + " goes first!\n"); //Shuffle effect and RNG that sets Hero::isTurn to choose a random player to go first.
		await sl(2500);
		cls();
		const myBattle = new Battle();
		await myBattle.run(Player1, Player2);
		//End of battle.

		await sl(2000);

		//Asking if the users want to play again--determines program loop continue/break.
		let QplayAgain: string;
		await sp("\n\nGG! Would you like to play again? (Y/N): ");
		QplayAgain = await cin.token();
		while (true)
		{
			if (QplayAgain == "Y" || QplayAgain == "y" || QplayAgain== "yes" || QplayAgain == "Yes")
			{
				await sp("Restarting game");
				await sp(".....", 350);
				break;
			}
			else if (QplayAgain == "N" || QplayAgain == "n" || QplayAgain == "no" || QplayAgain == "No")
			{
				await sp("Thank you for playing CMD Hero Fights, hope you had fun!! See you soon...\n\n");
				playAgain = false;
				await sl(5000);
				break;
			}
			else
			{
				await cin.ignoreLine();
				out("" + "Please enter yes or no. (Y/N): ");
				QplayAgain = await cin.token();
			}
		}
	}
	}
	return { main };
}
