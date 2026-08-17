import { readContract, addressArg, REWARDS_CONTRACT_ID } from './contract'

export async function getPoints(address) {
  const points = await readContract('get_points', [addressArg(address)], REWARDS_CONTRACT_ID)
  return Number(points)
}
