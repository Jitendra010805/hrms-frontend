import { gql } from "@apollo/client";

export const COMPLETE_ONBOARDING_TASK = gql`
  mutation CompleteOnboardingTask($request: CompleteOnboardingTaskRequestInput!) {
    completeOnboardingTask(request: $request) {
      success
      message
      statusCode
      data {
        taskId
        isCompleted
        newProgressPercentage
      }
    }
  }
`;

export const COMPLETE_ONBOARDING = gql`
  mutation CompleteOnboarding($request: CompleteOnboardingRequestInput!) {
    completeOnboarding(request: $request) {
      success
      message
      statusCode
      data {
        userId
        status
      }
    }
  }
`;

export const CREATE_EMPLOYEE = gql`
  mutation CreateEmployee($request: CreateEmployeeRequestInput!) {
    createEmployee(request: $request) {
      success
      message
      statusCode
      data {
        employeeId
        fullName
      }
    }
  }
`;

export const CLOCK_IN = gql`
  mutation ClockIn($request: ClockInRequestInput!) {
    clockIn(request: $request) {
      success
      message
      statusCode
      data {
        attendanceId
        clockInTime
        success
      }
    }
  }
`;

export const CLOCK_OUT = gql`
  mutation ClockOut($request: ClockOutRequestInput!) {
    clockOut(request: $request) {
      success
      message
      statusCode
      data {
        attendanceId
        clockOutTime
        productiveHours
        overtimeHours
      }
    }
  }
`;

export const RESET_TODAY_ATTENDANCE = gql`
  mutation ResetTodayAttendance($request: ResetTodayAttendanceRequestInput!) {
    resetTodayAttendance(request: $request) {
      success
      message
      statusCode
      data {
        success
      }
    }
  }
`;
