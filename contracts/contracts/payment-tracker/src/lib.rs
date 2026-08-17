#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, symbol_short, token,
    Address, Env, String, Symbol, Vec,
};

const TOKEN: Symbol = symbol_short!("TOKEN");
const ADMIN: Symbol = symbol_short!("ADMIN");
const REWARDS: Symbol = symbol_short!("REWARDS");
const NEXT_ID: Symbol = symbol_short!("NEXT_ID");

/// The rewards contract's public interface, declared here rather than
/// depending on the `rewards` crate directly. This generates a typed
/// `RewardsClient` for cross-contract calls (the same pattern
/// `soroban_sdk::token::Client` uses) without linking the rewards
/// contract's own implementation into this one's WASM — two `#[contract]`
/// impls can't share a build target, since each exports WASM functions
/// under its method names and those would collide.
#[soroban_sdk::contractclient(name = "RewardsClient")]
pub trait RewardsInterface {
    fn award_points(env: Env, user: Address, amount: i128) -> i128;
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum PaymentStatus {
    Completed,
    Refunded,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PaymentRecord {
    pub id: u64,
    pub from: Address,
    pub to: Address,
    pub amount: i128,
    pub memo: String,
    pub timestamp: u64,
    pub status: PaymentStatus,
}

#[contracttype]
enum DataKey {
    Payment(u64),
    ByAddress(Address),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PaymentEvent {
    #[topic]
    pub from: Address,
    #[topic]
    pub to: Address,
    pub id: u64,
    pub amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RefundEvent {
    #[topic]
    pub from: Address,
    #[topic]
    pub to: Address,
    pub id: u64,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidAmount = 3,
    PaymentNotFound = 4,
    NotRefundable = 5,
}

#[contract]
pub struct PaymentTracker;

#[contractimpl]
impl PaymentTracker {
    /// One-time setup: records the contract admin and which token (the
    /// native XLM Stellar Asset Contract on this network) payments are made
    /// in.
    pub fn initialize(env: Env, admin: Address, token: Address) -> Result<(), Error> {
        if env.storage().instance().has(&TOKEN) {
            return Err(Error::AlreadyInitialized);
        }
        env.storage().instance().set(&ADMIN, &admin);
        env.storage().instance().set(&TOKEN, &token);
        env.storage().instance().set(&NEXT_ID, &0u64);
        Ok(())
    }

    /// Wires up the rewards contract that earns loyalty points for senders.
    /// Admin-only; can be called again to point at a different deployment.
    pub fn set_rewards_contract(env: Env, rewards: Address) -> Result<(), Error> {
        let admin: Address = env
            .storage()
            .instance()
            .get(&ADMIN)
            .ok_or(Error::NotInitialized)?;
        admin.require_auth();

        env.storage().instance().set(&REWARDS, &rewards);
        Ok(())
    }

    /// Transfers `amount` of the tracked token from `from` to `to` and
    /// records a payment receipt. Requires `from`'s authorization.
    pub fn send_payment(
        env: Env,
        from: Address,
        to: Address,
        amount: i128,
        memo: String,
    ) -> Result<u64, Error> {
        from.require_auth();

        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        let token_address: Address = env
            .storage()
            .instance()
            .get(&TOKEN)
            .ok_or(Error::NotInitialized)?;

        let token_client = token::Client::new(&env, &token_address);
        token_client.transfer(&from, &to, &amount);

        let id: u64 = env.storage().instance().get(&NEXT_ID).unwrap_or(0);
        let record = PaymentRecord {
            id,
            from: from.clone(),
            to: to.clone(),
            amount,
            memo,
            timestamp: env.ledger().timestamp(),
            status: PaymentStatus::Completed,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Payment(id), &record);
        Self::append_index(&env, &from, id);
        Self::append_index(&env, &to, id);
        env.storage().instance().set(&NEXT_ID, &(id + 1));

        if let Some(rewards) = env.storage().instance().get::<_, Address>(&REWARDS) {
            let rewards_client = RewardsClient::new(&env, &rewards);
            rewards_client.award_points(&from, &amount);
        }

        PaymentEvent {
            from,
            to,
            id,
            amount,
        }
        .publish(&env);

        Ok(id)
    }

    /// Lets the original recipient send a completed payment back to the
    /// sender, flipping its status to `Refunded`.
    pub fn refund_payment(env: Env, id: u64) -> Result<(), Error> {
        let mut record: PaymentRecord = env
            .storage()
            .persistent()
            .get(&DataKey::Payment(id))
            .ok_or(Error::PaymentNotFound)?;

        if record.status != PaymentStatus::Completed {
            return Err(Error::NotRefundable);
        }

        record.to.require_auth();

        let token_address: Address = env
            .storage()
            .instance()
            .get(&TOKEN)
            .ok_or(Error::NotInitialized)?;
        let token_client = token::Client::new(&env, &token_address);
        token_client.transfer(&record.to, &record.from, &record.amount);

        record.status = PaymentStatus::Refunded;
        env.storage()
            .persistent()
            .set(&DataKey::Payment(id), &record);

        RefundEvent {
            from: record.from.clone(),
            to: record.to.clone(),
            id,
        }
        .publish(&env);

        Ok(())
    }

    pub fn get_payment(env: Env, id: u64) -> Result<PaymentRecord, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::Payment(id))
            .ok_or(Error::PaymentNotFound)
    }

    /// Ids of payments where `address` was either the sender or recipient,
    /// most recent first.
    pub fn list_payments_for(env: Env, address: Address) -> Vec<u64> {
        env.storage()
            .persistent()
            .get(&DataKey::ByAddress(address))
            .unwrap_or(Vec::new(&env))
    }

    pub fn payment_count(env: Env) -> u64 {
        env.storage().instance().get(&NEXT_ID).unwrap_or(0)
    }

    fn append_index(env: &Env, address: &Address, id: u64) {
        let key = DataKey::ByAddress(address.clone());
        let mut ids: Vec<u64> = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or(Vec::new(env));
        ids.push_front(id);
        env.storage().persistent().set(&key, &ids);
    }
}

mod test;
