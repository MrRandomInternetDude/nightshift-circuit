import {CITY_LIMIT} from "./city-v3.mjs";
// Arcade tire model: tune slip and yaw, not the vehicle's route or position.
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
const smoothstep = x => x * x * (3 - 2 * x)

export function stepDriving(car, input, dt, obstacles = [], bounds = [-CITY_LIMIT,-CITY_LIMIT,CITY_LIMIT,CITY_LIMIT]) {
  dt = clamp(dt, 0, 0.04)
  const throttle = Number(input.forward) - Number(input.back)
  const power = clamp(throttle, 0, 1)
  const steer = Number(input.left) - Number(input.right)
  const braking = Boolean(input.brake)
  const speed = Math.hypot(car.vx, car.vz)
  const forwardBefore = car.vx * Math.sin(car.heading) - car.vz * Math.cos(car.heading)
  const sidewaysBefore = car.vx * Math.cos(car.heading) + car.vz * Math.sin(car.heading)
  const speedLoad = smoothstep(clamp((speed - 9) / 19, 0, 1))
  const slideLoad = smoothstep(clamp((Math.abs(sidewaysBefore) - 2) / 9, 0, 1))
  // Yaw authority comes from longitudinal travel, not sideways momentum.
  const travel = Math.abs(forwardBefore)
  const travelDirection = Math.sign(forwardBefore)
  const countersteering = steer * sidewaysBefore * travelDirection < 0
  const yaw = braking
    ? (2.54 - 0.44 * speedLoad) * (countersteering ? 1 : 1 - 0.34 * slideLoad)
    : 1.83 - 0.57 * speedLoad
  const targetYaw = -steer * yaw * Math.min(1, travel / 8) * travelDirection
  const oldYaw = car.yawRate ?? 0
  const response = countersteering ? 25 : steer === 0 ? 20 : braking ? 10.5 : 17 - 4 * speedLoad
  if (speed > 0.5) {
    const settle = -Math.expm1(-dt * response)
    car.yawRate = oldYaw + (targetYaw - oldYaw) * settle
    car.heading += targetYaw * dt + (oldYaw - targetYaw) * settle / response
  } else {
    car.yawRate = 0
  }

  const sin = Math.sin(car.heading)
  const cos = Math.cos(car.heading)
  let longitudinal = car.vx * sin - car.vz * cos
  let lateral = car.vx * cos + car.vz * sin
  longitudinal += throttle * (throttle > 0 ? 22 : 15) * dt
  // Power keeps the slide moving; a lifted throttle still sheds speed.
  const drag = braking ? (1.58 - 0.62 * power + 0.11 * slideLoad) : throttle ? 0.68 : 1.45
  longitudinal *= Math.exp(-dt * drag)
  longitudinal = clamp(longitudinal, -10, 29)
  // Grip rises progressively at big slip, and blends back in on brake release.
  const driftGrip = 1.22 + 0.95 * slideLoad + 0.84 * (1 - power) + (countersteering ? 0.65 : 0)
  const streetGrip = 7.3 - 0.55 * speedLoad
  const grip = braking ? driftGrip : streetGrip
  car.lateralGrip ??= 7.3
  car.lateralGrip += (grip - car.lateralGrip) * (1 - Math.exp(-dt * (braking ? 20 : 14)))
  lateral *= Math.exp(-dt * car.lateralGrip)
  car.vx = longitudinal * sin + lateral * cos
  car.vz = -longitudinal * cos + lateral * sin

  const hits = (x, z) => obstacles.some(o => Math.abs(o.x - x) < o.halfX + 0.85 && Math.abs(o.z - z) < o.halfZ + 0.85)
  const nextX = car.x + car.vx * dt
  const nextZ = car.z + car.vz * dt
  if (hits(nextX, car.z)) car.vx *= -0.24
  else car.x = nextX
  if (hits(car.x, nextZ)) car.vz *= -0.24
  else car.z = nextZ
  for (const axis of ['x', 'z']) {
    const [min,max] = axis === "x" ? [bounds[0],bounds[2]] : [bounds[1],bounds[3]]
    if (car[axis] < min || car[axis] > max) {
      car[axis] = clamp(car[axis],min,max)
      car['v' + axis] *= -0.28
    }
  }

  car.slip = braking && speed > 6 ? Math.abs(lateral) : 0
  if (car.slip > 1.55) car.points += car.slip * dt * 12
  return car
}
