#![cfg(test)]

use super::*;
use soroban_sdk::testutils::Address as _;
use soroban_sdk::{token, Env, String};

fn create_token<'a>(
    env: &'a Env,
    admin: &Address,
) -> (Address, token::Client<'a>, token::StellarAssetClient<'a>) {
    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let address = sac.address();
    (
        address.clone(),
        token::Client::new(env, &address),
        token::StellarAssetClient::new(env, &address),
    )
}

fn setup<'a>(
    env: &'a Env,
) -> (
    PaymentTrackerClient<'a>,
    token::Client<'a>,
    token::StellarAssetClient<'a>,
    Address,
) {
    let admin = Address::generate(env);
    let (token_address, token_client, token_admin) = create_token(env, &admin);

    let contract_id = env.register(PaymentTracker, ());
    let client = PaymentTrackerClient::new(env, &contract_id);
    client.initialize(&admin, &token_address);

    (client, token_client, token_admin, admin)
}

#[test]
fn send_payment_transfers_funds_and_records_a_receipt() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, token_client, token_admin, _admin) = setup(&env);

    let sender = Address::generate(&env);
    let recipient = Address::generate(&env);
    token_admin.mint(&sender, &1_000_0000000);

    let memo = String::from_str(&env, "coffee");
    let id = client.send_payment(&sender, &recipient, &500_0000000, &memo);

    assert_eq!(id, 0);
    assert_eq!(token_client.balance(&sender), 500_0000000);
    assert_eq!(token_client.balance(&recipient), 500_0000000);

    let record = client.get_payment(&id);
    assert_eq!(record.from, sender);
    assert_eq!(record.to, recipient);
    assert_eq!(record.amount, 500_0000000);
    assert_eq!(record.status, PaymentStatus::Completed);

    assert_eq!(client.list_payments_for(&sender).len(), 1);
    assert_eq!(client.list_payments_for(&recipient).len(), 1);
    assert_eq!(client.payment_count(), 1);
}

#[test]
fn refund_payment_reverses_the_transfer_and_updates_status() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, token_client, token_admin, _admin) = setup(&env);

    let sender = Address::generate(&env);
    let recipient = Address::generate(&env);
    token_admin.mint(&sender, &1_000_0000000);

    let memo = String::from_str(&env, "");
    let id = client.send_payment(&sender, &recipient, &500_0000000, &memo);

    client.refund_payment(&id);

    assert_eq!(token_client.balance(&sender), 1_000_0000000);
    assert_eq!(token_client.balance(&recipient), 0);
    assert_eq!(client.get_payment(&id).status, PaymentStatus::Refunded);
}

#[test]
fn send_payment_rejects_a_non_positive_amount() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, _token_client, _token_admin, _admin) = setup(&env);

    let sender = Address::generate(&env);
    let recipient = Address::generate(&env);
    let memo = String::from_str(&env, "");

    let result = client.try_send_payment(&sender, &recipient, &0, &memo);
    assert_eq!(result, Err(Ok(Error::InvalidAmount)));
}

#[test]
fn refund_payment_rejects_a_second_refund() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, _token_client, token_admin, _admin) = setup(&env);

    let sender = Address::generate(&env);
    let recipient = Address::generate(&env);
    token_admin.mint(&sender, &1_000_0000000);

    let memo = String::from_str(&env, "");
    let id = client.send_payment(&sender, &recipient, &500_0000000, &memo);
    client.refund_payment(&id);

    let result = client.try_refund_payment(&id);
    assert_eq!(result, Err(Ok(Error::NotRefundable)));
}

#[test]
fn set_rewards_contract_requires_admin_authorization() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, _token_client, _token_admin, _admin) = setup(&env);
    let rewards_address = Address::generate(&env);

    // With mock_all_auths every require_auth trivially succeeds, so this
    // only checks the happy path: it doesn't panic and the address sticks.
    client.set_rewards_contract(&rewards_address);
}

#[test]
fn set_rewards_contract_rejects_a_non_admin() {
    let env = Env::default();
    // No mock_all_auths(): the admin never authorizes this call.
    let (client, _token_client, _token_admin, _admin) = setup(&env);
    let rewards_address = Address::generate(&env);

    let result = client.try_set_rewards_contract(&rewards_address);
    assert!(result.is_err());
}

#[test]
fn send_payment_awards_rewards_points_via_an_inter_contract_call() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, token_client, token_admin, admin) = setup(&env);

    let rewards_id = env.register(rewards::Rewards, ());
    let rewards_client = rewards::RewardsClient::new(&env, &rewards_id);
    rewards_client.initialize(&admin, &client.address);
    client.set_rewards_contract(&rewards_id);

    let sender = Address::generate(&env);
    let recipient = Address::generate(&env);
    token_admin.mint(&sender, &1_000_0000000);

    let memo = String::from_str(&env, "");
    client.send_payment(&sender, &recipient, &35_0000000, &memo);

    // 35_0000000 stroops = 35 whole XLM => 35 points.
    assert_eq!(rewards_client.get_points(&sender), 35);
    assert_eq!(rewards_client.total_points_awarded(), 35);
    assert_eq!(token_client.balance(&recipient), 35_0000000);
}

#[test]
fn send_payment_without_a_configured_rewards_contract_still_succeeds() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, token_client, token_admin, _admin) = setup(&env);

    let sender = Address::generate(&env);
    let recipient = Address::generate(&env);
    token_admin.mint(&sender, &1_000_0000000);

    let memo = String::from_str(&env, "");
    let id = client.send_payment(&sender, &recipient, &500_0000000, &memo);

    assert_eq!(client.get_payment(&id).status, PaymentStatus::Completed);
    assert_eq!(token_client.balance(&recipient), 500_0000000);
}
