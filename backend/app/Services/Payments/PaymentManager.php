<?php

namespace App\Services\Payments;

use App\Services\Payments\Contracts\PaymentProviderInterface;
use App\Services\Payments\Providers\SandboxProvider;
use InvalidArgumentException;

/** Retrouve le bon prestataire pour un moyen de paiement. Même principe que AIManager. */
class PaymentManager
{
    private array $instances = [];

    /** Un prestataire par son nom, ou null s'il est inconnu OU pas configuré. */
    public function provider(string $name): ?PaymentProviderInterface
    {
        $config = config("payments.providers.{$name}");

        if (! $config) {
            return null;
        }

        $provider = $this->instances[$name] ??= $this->make($name, $config);

        return $provider->isConfigured() ? $provider : null;
    }

    public function providerForMethod(string $method): ?PaymentProviderInterface
    {
        $providerName = config("payments.methods.{$method}.provider");

        return $providerName ? $this->provider($providerName) : null;
    }

    /** Les moyens de paiement réellement proposables aujourd'hui. */
    public function availableMethods(): array
    {
        $available = [];

        foreach (config('payments.methods', []) as $id => $method) {
            if ($this->provider($method['provider']) !== null) {
                $available[$id] = $method;
            }
        }

        return $available;
    }

    private function make(string $name, array $config): PaymentProviderInterface
    {
        return match ($config['driver'] ?? null) {
            'sandbox' => new SandboxProvider($name, $config),
            // Ici viendront 'cinetpay', 'campay', 'mtn_momo'... : une ligne par prestataire.
            default => throw new InvalidArgumentException("Pilote de paiement inconnu pour « {$name} »."),
        };
    }
}