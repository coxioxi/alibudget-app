package com.coxioxiInc.Budget.repositories;

import com.coxioxiInc.Budget.model.CreditCard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CreditCardRepository extends JpaRepository<CreditCard, UUID> {
    List<CreditCard> findAllByUserId (UUID userId);
    Optional<CreditCard> findByIdAndUserId(UUID creditCardId, UUID userId);
    void deleteByIdAndUserId(UUID creditCardId, UUID userId);
}
