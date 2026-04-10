

pipeline {
  agent any

  tools {
    jdk 'jdk17'
    maven 'maven3'
    nodejs 'node20'
  }

  options {
    timeout(time: 60, unit: 'MINUTES')
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '30', artifactNumToKeepStr: '20'))
    ansiColor('xterm')
    timestamps()
    skipDefaultCheckout(true)
  }

  parameters {
    choice(
      name: 'SERVICE_SCOPE',
      choices: [
        'all',
        'frontend',
        'ops-service',
        'identity-service',
        'order-service',
        'payment-service',
        'api-gateway',
      ],
      description: 'Build and test scope. Pick one backend service when others are broken or you only need that artifact.'
    )
    booleanParam(name: 'SKIP_TESTS', defaultValue: false, description: 'Skip frontend Vitest and backend Maven tests (still runs frontend lint and builds).')
    booleanParam(name: 'RUN_DEPLOY', defaultValue: false, description: 'On main only: deploy after success. VM if GCE_DEPLOY_HOST is set (parameter or job env), else Docker on the Jenkins agent. Leave unchecked for CI-only until the VM (or agent Docker) is ready.')
    string(name: 'GCE_DEPLOY_HOST', defaultValue: '', trim: true, description: 'VM IP or hostname (optional if the same value is in Jenkins Secret text credential; see GCE_DEPLOY_HOST_SECRET_CREDENTIAL_ID).')
    string(name: 'GCE_DEPLOY_HOST_SECRET_CREDENTIAL_ID', defaultValue: 'GCE_DEPLOY_HOST', trim: true, description: 'Jenkins "Secret text" credential ID for the VM IP/host, used when the parameter above and env GCE_DEPLOY_HOST are empty. Set empty to skip.')
    string(name: 'GCE_DEPLOY_USER', defaultValue: 'deploy', trim: true, description: 'SSH user on the VM (needs Docker and git; repo cloned at GCE_REMOTE_APP_DIR).')
    string(name: 'GCE_REMOTE_APP_DIR', defaultValue: '/opt/gusto-resto', trim: true, description: 'Absolute path to the repo on the VM.')
    string(name: 'VM_DEPLOY_GIT_REF', defaultValue: 'main', trim: true, description: 'Git ref to checkout on the VM before pull (e.g. main).')
    string(name: 'VM_SSH_CREDENTIAL_ID', defaultValue: 'gce-deploy-ssh', trim: true, description: 'Jenkins "SSH Username with private key" credential ID for VM login. Set empty to use the agent default ~/.ssh keys only.')
  }

  environment {
    CI = 'true'
    AUTH_SECRET = '0000000000000000000000000000000000000000000000000000000000000000'
    MAVEN_OPTS = '-Dmaven.repo.local=.m2/repository'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        script {
          
          
          int onMain = sh(
            returnStatus: true,
            script: 'git rev-parse --verify --quiet refs/remotes/origin/main >/dev/null && test "$(git rev-parse HEAD)" = "$(git rev-parse refs/remotes/origin/main)"'
          )
          env.IS_MAIN_BRANCH = (onMain == 0) ? 'true' : 'false'
          echo "IS_MAIN_BRANCH=${env.IS_MAIN_BRANCH}"
        }
      }
    }

    stage('Frontend') {
      when {
        anyOf {
          expression { (params.SERVICE_SCOPE ?: 'all') == 'all' }
          expression { (params.SERVICE_SCOPE ?: 'all') == 'frontend' }
        }
      }
      stages {
        stage('Install') {
          steps {
            dir('frontend') {
              sh 'set -euxo pipefail && npm ci'
            }
          }
        }
        stage('Lint and test') {
          failFast true
          parallel {
            stage('Lint') {
              steps {
                dir('frontend') {
                  sh 'set -euxo pipefail && npm run lint'
                }
              }
            }
            stage('Test') {
              when {
                expression { return !(params.SKIP_TESTS ?: false) }
              }
              steps {
                dir('frontend') {
                  sh 'set -euxo pipefail && NODE_ENV=test npm run test'
                }
              }
            }
          }
        }
        stage('Build') {
          steps {
            dir('frontend') {
              sh 'set -euxo pipefail && npm run build'
            }
          }
        }
      }
    }

    stage('Backend: build and test') {
      when {
        anyOf {
          expression { (params.SERVICE_SCOPE ?: 'all') == 'all' }
          expression { (params.SERVICE_SCOPE ?: 'all') == 'ops-service' }
          expression { (params.SERVICE_SCOPE ?: 'all') == 'identity-service' }
          expression { (params.SERVICE_SCOPE ?: 'all') == 'order-service' }
          expression { (params.SERVICE_SCOPE ?: 'all') == 'payment-service' }
          expression { (params.SERVICE_SCOPE ?: 'all') == 'api-gateway' }
        }
      }
      steps {
        script {
          def scope = params.SERVICE_SCOPE ?: 'all'
          def allServices = [
            'ops-service',
            'identity-service',
            'order-service',
            'payment-service',
            'api-gateway',
          ]
          def services = scope == 'all' ? allServices : [scope]
          def branches = [:]
          services.each { svc ->
            def name = svc
            branches[name] = {
              dir("backend/${name}") {
                sh(
                  params.SKIP_TESTS
                    ? 'mvn -B -ntp clean verify -DskipTests'
                    : 'mvn -B -ntp clean verify'
                )
              }
            }
          }
          parallel branches
        }
      }
    }

    stage('Package artifacts') {
      when {
        allOf {
          anyOf {
            expression { return env.IS_MAIN_BRANCH == 'true' }
            buildingTag()
          }
          anyOf {
            expression { (params.SERVICE_SCOPE ?: 'all') == 'all' }
            expression { (params.SERVICE_SCOPE ?: 'all') != 'frontend' }
          }
        }
      }
      steps {
        sh '''
          set -eu
          if ! ls backend/*/target/*.jar >/dev/null 2>&1; then
            echo "No JARs under backend/*/target/"
            exit 1
          fi
          tar -czf build-artifacts.tar.gz backend/*/target/*.jar
        '''
      }
    }

    stage('Deploy') {
      when {
        allOf {
          expression { return env.IS_MAIN_BRANCH == 'true' }
          expression { return params.RUN_DEPLOY != false }
        }
      }
      steps {
        script {
          def hostParam = (params.GCE_DEPLOY_HOST ?: '').trim()
          def hostEnv = (env.GCE_DEPLOY_HOST ?: '').trim()
          def host = (hostParam ?: hostEnv).trim()
          def secretCredId = (params.GCE_DEPLOY_HOST_SECRET_CREDENTIAL_ID ?: '').trim()
          if (!host && secretCredId) {
            withCredentials([string(credentialsId: secretCredId, variable: 'BOUND_GCE_DEPLOY_HOST')]) {
              host = (env.BOUND_GCE_DEPLOY_HOST ?: '').trim()
            }
          }
          def hostFromSecret = !hostParam && !hostEnv && host && secretCredId
          echo "Deploy target: RUN_DEPLOY=true, host from parameter=${hostParam ? 'set' : 'empty'}, from env=${hostEnv ? 'set' : 'empty'}, from secret credential=${hostFromSecret ? 'yes' : 'no'}, using VM SSH=${host ? 'yes' : 'no'}"
          def user = (params.GCE_DEPLOY_USER ?: 'deploy').trim()
          def remoteDir = (params.GCE_REMOTE_APP_DIR ?: '/opt/gusto-resto').trim()
          def gitRef = (params.VM_DEPLOY_GIT_REF ?: 'main').trim()
          def credId = (params.VM_SSH_CREDENTIAL_ID ?: env.VM_SSH_CREDENTIAL_ID ?: '').trim()

          if (host) {
            if (!(gitRef ==~ /^[a-zA-Z0-9._\/-]+$/)) {
              error("Invalid VM_DEPLOY_GIT_REF: ${gitRef}")
            }
            if (!(remoteDir ==~ /^[a-zA-Z0-9_.\/-]+$/)) {
              error("Invalid GCE_REMOTE_APP_DIR (use a simple absolute path): ${remoteDir}")
            }
            if (!(user ==~ /^[a-zA-Z0-9._-]+$/)) {
              error("Invalid GCE_DEPLOY_USER: ${user}")
            }
            if (!(host ==~ /^[a-zA-Z0-9.:\[\]%+\/_-]+$/)) {
              error("Invalid GCE_DEPLOY_HOST: ${host}")
            }

            echo "Deploying to VM ${user}@${host} (repo ${remoteDir}, ref ${gitRef})"
            withEnv([
              "VM_SSH_REMOTE=${user}@${host}",
              "VM_REMOTE_DIR=${remoteDir}",
              "VM_GIT_REF=${gitRef}",
            ]) {
              if (credId) {
                sshagent([credId]) {
                  sh '''
                    set -euxo pipefail
                    command -v ssh >/dev/null 2>&1 || { echo "ssh not on PATH"; exit 1; }
                    SSH_OPTS='-o BatchMode=yes -o StrictHostKeyChecking=accept-new'
                    ssh ${SSH_OPTS} "${VM_SSH_REMOTE}" "set -euxo pipefail; cd \"${VM_REMOTE_DIR}\"; git fetch origin; git checkout \"${VM_GIT_REF}\"; git pull --ff-only origin \"${VM_GIT_REF}\"; ./scripts/run-local.sh start"
                  '''
                  sh '''
                    set -euxo pipefail
                    SSH_OPTS='-o BatchMode=yes -o StrictHostKeyChecking=accept-new'
                    for svc in identity-service order-service ops-service payment-service api-gateway; do
                      retries=60
                      until [ "$retries" -eq 0 ] || [ "$(ssh ${SSH_OPTS} "${VM_SSH_REMOTE}" docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' gusto-resto-${svc}-1)" = "healthy" ]; do
                        sleep 2
                        retries=$((retries - 1))
                      done
                      status="$(ssh ${SSH_OPTS} "${VM_SSH_REMOTE}" docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' gusto-resto-${svc}-1)"
                      [ "$status" = "healthy" ]
                    done
                  '''
                }
              } else {
                sh '''
                  set -euxo pipefail
                  command -v ssh >/dev/null 2>&1 || { echo "ssh not on PATH"; exit 1; }
                  SSH_OPTS='-o BatchMode=yes -o StrictHostKeyChecking=accept-new'
                  ssh ${SSH_OPTS} "${VM_SSH_REMOTE}" "set -euxo pipefail; cd \"${VM_REMOTE_DIR}\"; git fetch origin; git checkout \"${VM_GIT_REF}\"; git pull --ff-only origin \"${VM_GIT_REF}\"; ./scripts/run-local.sh start"
                '''
                sh '''
                  set -euxo pipefail
                  SSH_OPTS='-o BatchMode=yes -o StrictHostKeyChecking=accept-new'
                  for svc in identity-service order-service ops-service payment-service api-gateway; do
                    retries=60
                    until [ "$retries" -eq 0 ] || [ "$(ssh ${SSH_OPTS} "${VM_SSH_REMOTE}" docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' gusto-resto-${svc}-1)" = "healthy" ]; do
                      sleep 2
                      retries=$((retries - 1))
                    done
                    status="$(ssh ${SSH_OPTS} "${VM_SSH_REMOTE}" docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' gusto-resto-${svc}-1)"
                    [ "$status" = "healthy" ]
                  done
                '''
              }
            }
          } else {
            echo 'GCE_DEPLOY_HOST not set; attempting deploy on Jenkins agent (Docker)'
            def dockerRc = sh(returnStatus: true, script: 'command -v docker >/dev/null 2>&1')
            if (dockerRc != 0) {
              error('''Deploy failed: no VM host resolved and this Jenkins agent has no Docker.

Fix one of these:

  1) VM IP in Jenkins: create a "Secret text" credential whose ID matches GCE_DEPLOY_HOST_SECRET_CREDENTIAL_ID (default: GCE_DEPLOY_HOST). The pipeline reads it automatically when the host parameter is empty.

  2) VM IP in the build: use "Build with Parameters", set GCE_DEPLOY_HOST, check RUN_DEPLOY. Or set job env GCE_DEPLOY_HOST.

  3) Agent deploy: install Docker on the Jenkins node so `docker` is on PATH.

  4) CI only: leave RUN_DEPLOY unchecked.''')
            }
            def scope = params.SERVICE_SCOPE ?: 'all'
            def composeServices = [
              'identity-service',
              'order-service',
              'ops-service',
              'payment-service',
              'api-gateway',
              'frontend',
            ]
            def withHealthcheck = [
              'identity-service',
              'order-service',
              'ops-service',
              'payment-service',
              'api-gateway',
            ]
            def toStart
            if (scope == 'all') {
              toStart = composeServices
            } else if (scope == 'frontend') {
              toStart = ['frontend']
            } else {
              toStart = [scope]
            }
            def toHealth = toStart.findAll { withHealthcheck.contains(it) }
            env.DEPLOY_START_LIST = toStart.join(' ')
            env.DEPLOY_HEALTH_LIST = toHealth.join(' ')
            sh '''
              set -euxo pipefail
              ./scripts/run-local.sh start ${DEPLOY_START_LIST}
              if [ -n "${DEPLOY_HEALTH_LIST}" ]; then
                for svc in ${DEPLOY_HEALTH_LIST}; do
                  retries=60
                  until [ "$retries" -eq 0 ] || [ "$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' gusto-resto-${svc}-1)" = "healthy" ]; do
                    sleep 2
                    retries=$((retries - 1))
                  done
                  status="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' gusto-resto-${svc}-1)"
                  [ "$status" = "healthy" ]
                done
              fi
            '''
          }
        }
      }
    }
  }

  post {
    always {
      junit allowEmptyResults: true, testResults: 'backend/**/target/surefire-reports/*.xml'
      archiveArtifacts allowEmptyArchive: true, artifacts: 'build-artifacts.tar.gz, backend/**/target/*.jar'
      cleanWs()
    }
    success {
      echo 'Pipeline completed successfully.'
    }
    failure {
      echo 'Pipeline failed. See stage logs and JUnit.'
    }
  }
}
